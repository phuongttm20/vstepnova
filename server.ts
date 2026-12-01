import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function roundHalf(value: number): number {
  const clamped = Math.max(0, Math.min(10, Number(value) || 0));
  return Math.round(clamped * 2) / 2;
}

function scoreToCefrLabel(score: number): string {
  if (score >= 8.5) return 'Bậc 5 · C1';
  if (score >= 6.0) return 'Bậc 4 · B2';
  if (score >= 4.0) return 'Bậc 3 · B1';
  return 'Chưa đạt B1';
}

const PREBUILT_VOICES = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'] as const;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.post('/api/tts', async (req, res) => {
    try {
      const { mode, text, voiceName, style, dialogueLines } = req.body ?? {};
      const ai = getAiClient();

      if (mode === 'dialogue' && Array.isArray(dialogueLines) && dialogueLines.length > 0) {
        const uniqueSpeakers: string[] = [];
        for (const line of dialogueLines) {
          const sp = String(line?.speaker || 'Speaker').trim();
          if (!uniqueSpeakers.includes(sp)) {
            uniqueSpeakers.push(sp);
          }
        }
        const speakerA = uniqueSpeakers[0] || 'Speaker A';
        const speakerB = uniqueSpeakers[1] || 'Speaker B';

        const parts = dialogueLines.map((line: { speaker?: string; style?: string; text?: string }) => {
          const speaker = String(line?.speaker || speakerA).trim();
          const normalizedSpeaker = speaker === speakerA || speaker === speakerB ? speaker : speakerB;
          const lineText = String(line?.text || '').trim();
          return {
            text: `${normalizedSpeaker}: ${lineText}`,
            speechMetadata: {
              speaker: normalizedSpeaker,
              style: line?.style ? String(line.style) : 'Natural, clear VSTEP listening exam voice',
            },
          };
        });

        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash-tts',
          contents: [
            {
              role: 'user',
              parts,
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              multiSpeakerVoiceConfig: {
                speakerVoiceConfigs: [
                  {
                    speaker: speakerA,
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName: 'Kore' },
                    },
                  },
                  {
                    speaker: speakerB,
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName: 'Puck' },
                    },
                  },
                ],
              },
            },
          },
        });

        const audioBase64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!audioBase64) {
          res.status(502).json({ error: 'Không nhận được dữ liệu âm thanh hội thoại từ Gemini TTS.' });
          return;
        }
        res.json({ audioBase64, mimeType: 'audio/wav' });
        return;
      }

      const singleText = String(text || '').trim();
      if (!singleText) {
        res.status(400).json({ error: 'Thiếu nội dung văn bản để tạo giọng đọc.' });
        return;
      }

      const selectedVoice = PREBUILT_VOICES.includes(voiceName) ? voiceName : 'Kore';

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: singleText,
                speechMetadata: {
                  style: style ? String(style) : 'Clear, natural standard English voice at moderate pace',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoice },
            },
          },
        },
      });

      const audioBase64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!audioBase64) {
        res.status(502).json({ error: 'Không nhận được dữ liệu âm thanh từ Gemini TTS.' });
        return;
      }

      res.json({ audioBase64, mimeType: 'audio/wav' });
    } catch (error) {
      console.error('TTS error:', error);
      const message = error instanceof Error ? error.message : 'Lỗi máy chủ tạo giọng đọc AI.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/speaking/evaluate', async (req, res) => {
    try {
      const { audioBase64, mimeType, transcript, part, topicTitle, prompt, targetLevel } = req.body ?? {};
      const ai = getAiClient();

      let finalTranscript = String(transcript || '').trim();

      if (audioBase64 && typeof audioBase64 === 'string') {
        const rawBase64 = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
        if (rawBase64) {
          try {
            const transcribeRes = await ai.models.generateContent({
              model: 'gemini-3.5-transcribe',
              contents: {
                parts: [
                  {
                    inlineData: {
                      mimeType: String(mimeType || 'audio/webm'),
                      data: rawBase64,
                    },
                  },
                  {
                    text: 'Transcribe the English speech accurately without adding extra commentary.',
                  },
                ],
              },
            });
            const transcribed = transcribeRes.text?.trim();
            if (transcribed) {
              finalTranscript = transcribed;
            }
          } catch (transcribeErr) {
            console.warn('Transcription fallback to client transcript:', transcribeErr);
          }
        }
      }

      if (!finalTranscript) {
        res.status(400).json({
          error: 'Không nhận diện được lời nói từ bản ghi âm. Vui lòng nói rõ hơn hoặc nhập câu trả lời vào ô văn bản.',
        });
        return;
      }

      const evalRes = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          `Bạn là giám khảo chấm thi VSTEP Speaking chuẩn Bộ GD&ĐT Việt Nam.`,
          `Thang điểm quy đổi VSTEP chính thức: Dưới 4.0 (Chưa đạt B1) | 4.0 - 5.5 (B1 · Bậc 3) | 6.0 - 8.0 (B2 · Bậc 4) | 8.5 - 10.0 (C1 · Bậc 5).`,
          `Phần thi: ${part || 'Speaking'}`,
          `Chủ đề: ${topicTitle || 'General'}`,
          `Đề bài: ${prompt || ''}`,
          `Mục tiêu thí sinh hướng tới: ${targetLevel || 'B2'}`,
          `Câu trả lời của thí sinh (transcript): """${finalTranscript}"""`,
          `Hãy đánh giá công tâm theo 4 tiêu chí VSTEP (thang 0–10, làm tròn 0.5): Fluency & Coherence, Lexical Resource, Grammatical Range & Accuracy, Pronunciation & Naturalness.`,
          `Nhận xét ngắn gọn, cụ thể bằng tiếng Việt, chỉ ra điểm mạnh, điểm cần cải thiện, và viết lại phiên bản nâng cấp của chính câu trả lời này ở 2 mức B1 (4.0-5.5) và B2 (6.0-8.0) bằng tiếng Anh.`,
        ].join('\n'),
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallScore: { type: Type.NUMBER },
              criteria: {
                type: Type.OBJECT,
                properties: {
                  fluencyCoherence: {
                    type: Type.OBJECT,
                    properties: {
                      score: { type: Type.NUMBER },
                      comment: { type: Type.STRING },
                    },
                    required: ['score', 'comment'],
                  },
                  lexicalResource: {
                    type: Type.OBJECT,
                    properties: {
                      score: { type: Type.NUMBER },
                      comment: { type: Type.STRING },
                    },
                    required: ['score', 'comment'],
                  },
                  grammaticalRange: {
                    type: Type.OBJECT,
                    properties: {
                      score: { type: Type.NUMBER },
                      comment: { type: Type.STRING },
                    },
                    required: ['score', 'comment'],
                  },
                  pronunciationAccuracy: {
                    type: Type.OBJECT,
                    properties: {
                      score: { type: Type.NUMBER },
                      comment: { type: Type.STRING },
                    },
                    required: ['score', 'comment'],
                  },
                },
                required: ['fluencyCoherence', 'lexicalResource', 'grammaticalRange', 'pronunciationAccuracy'],
              },
              strengths: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              improvements: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              upgradedVersion: {
                type: Type.OBJECT,
                properties: {
                  b1: { type: Type.STRING },
                  b2: { type: Type.STRING },
                },
                required: ['b1', 'b2'],
              },
            },
            required: ['overallScore', 'criteria', 'strengths', 'improvements', 'upgradedVersion'],
          },
        },
      });

      const parsed = JSON.parse(evalRes.text || '{}');
      const fluencyScore = roundHalf(parsed.criteria?.fluencyCoherence?.score);
      const lexicalScore = roundHalf(parsed.criteria?.lexicalResource?.score);
      const grammarScore = roundHalf(parsed.criteria?.grammaticalRange?.score);
      const pronunciationScore = roundHalf(parsed.criteria?.pronunciationAccuracy?.score);
      const avgScore = roundHalf((fluencyScore + lexicalScore + grammarScore + pronunciationScore) / 4);
      const overallScore = parsed.overallScore !== undefined ? roundHalf(parsed.overallScore) : avgScore;

      res.json({
        transcript: finalTranscript,
        overallScore,
        cefrLevel: scoreToCefrLabel(overallScore),
        criteria: {
          fluencyCoherence: {
            score: fluencyScore,
            comment: parsed.criteria?.fluencyCoherence?.comment || '',
          },
          lexicalResource: {
            score: lexicalScore,
            comment: parsed.criteria?.lexicalResource?.comment || '',
          },
          grammaticalRange: {
            score: grammarScore,
            comment: parsed.criteria?.grammaticalRange?.comment || '',
          },
          pronunciationAccuracy: {
            score: pronunciationScore,
            comment: parsed.criteria?.pronunciationAccuracy?.comment || '',
          },
        },
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
        improvements: Array.isArray(parsed.improvements) ? parsed.improvements : [],
        upgradedVersion: {
          b1: parsed.upgradedVersion?.b1 || '',
          b2: parsed.upgradedVersion?.b2 || '',
        },
      });
    } catch (error) {
      console.error('Speaking evaluation error:', error);
      const message = error instanceof Error ? error.message : 'Lỗi máy chủ chấm điểm Speaking.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/writing/evaluate', async (req, res) => {
    try {
      const { taskType, topicTitle, prompt, responseText, targetLevel } = req.body ?? {};
      const text = String(responseText || '').trim();
      const wordCount = text ? text.split(/\s+/).length : 0;

      if (wordCount < 20) {
        res.status(400).json({ error: 'Vui lòng viết tối thiểu 20 từ tiếng Anh trước khi chấm điểm.' });
        return;
      }

      const ai = getAiClient();
      const minWords = taskType === 'task1' ? 120 : 250;

      const evalRes = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          `Bạn là giám khảo chấm thi VSTEP Writing chuẩn Bộ GD&ĐT Việt Nam.`,
          `Thang điểm quy đổi VSTEP chính thức: Dưới 4.0 (Chưa đạt B1) | 4.0 - 5.5 (B1 · Bậc 3) | 6.0 - 8.0 (B2 · Bậc 4) | 8.5 - 10.0 (C1 · Bậc 5).`,
          `Dạng bài: ${taskType === 'task1' ? 'Task 1 (Letter/Email, tối thiểu 120 từ)' : 'Task 2 (Essay, tối thiểu 250 từ)'}`,
          `Chủ đề: ${topicTitle || ''}`,
          `Đề bài: ${prompt || ''}`,
          `Mục tiêu thí sinh: ${targetLevel || 'B2'}`,
          `Số từ bài viết: ${wordCount} từ (quy định tối thiểu ${minWords} từ).`,
          `Bài làm của thí sinh:\n"""${text}"""`,
          `Hãy chấm theo 4 tiêu chí VSTEP (thang 0-10, làm tròn 0.5): Task Fulfillment, Organization, Vocabulary, Grammar.`,
          `Cung cấp nhận xét tổng quát bằng tiếng Việt, tối đa 5 lỗi ngữ pháp/diễn đạt cụ thể kèm câu sửa và giải thích tiếng Việt, cùng 4-6 gợi ý nâng cấp từ vựng lên trình độ B2.`,
        ].join('\n'),
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallScore: { type: Type.NUMBER },
              wordCountCheck: { type: Type.STRING },
              criteria: {
                type: Type.OBJECT,
                properties: {
                  taskFulfillment: {
                    type: Type.OBJECT,
                    properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } },
                    required: ['score', 'comment'],
                  },
                  organization: {
                    type: Type.OBJECT,
                    properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } },
                    required: ['score', 'comment'],
                  },
                  vocabulary: {
                    type: Type.OBJECT,
                    properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } },
                    required: ['score', 'comment'],
                  },
                  grammar: {
                    type: Type.OBJECT,
                    properties: { score: { type: Type.NUMBER }, comment: { type: Type.STRING } },
                    required: ['score', 'comment'],
                  },
                },
                required: ['taskFulfillment', 'organization', 'vocabulary', 'grammar'],
              },
              overallFeedback: { type: Type.STRING },
              grammarCorrections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    original: { type: Type.STRING },
                    corrected: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                  },
                  required: ['original', 'corrected', 'explanation'],
                },
              },
              vocabularyUpgrades: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    basic: { type: Type.STRING },
                    upgradedB2: { type: Type.STRING },
                    meaning: { type: Type.STRING },
                  },
                  required: ['basic', 'upgradedB2', 'meaning'],
                },
              },
            },
            required: ['overallScore', 'wordCountCheck', 'criteria', 'overallFeedback', 'grammarCorrections', 'vocabularyUpgrades'],
          },
        },
      });

      const parsed = JSON.parse(evalRes.text || '{}');
      const tfScore = roundHalf(parsed.criteria?.taskFulfillment?.score);
      const orgScore = roundHalf(parsed.criteria?.organization?.score);
      const vocScore = roundHalf(parsed.criteria?.vocabulary?.score);
      const grScore = roundHalf(parsed.criteria?.grammar?.score);
      const avgScore = roundHalf((tfScore + orgScore + vocScore + grScore) / 4);
      const overallScore = parsed.overallScore !== undefined ? roundHalf(parsed.overallScore) : avgScore;

      res.json({
        wordCount,
        wordCountCheck:
          parsed.wordCountCheck ||
          (wordCount >= minWords
            ? `Đạt chuẩn độ dài tối thiểu (${wordCount}/${minWords} từ).`
            : `Chưa đủ độ dài tối thiểu (${wordCount}/${minWords} từ) — có thể bị trừ điểm Task Fulfillment.`),
        overallScore,
        cefrLevel: scoreToCefrLabel(overallScore),
        criteria: {
          taskFulfillment: { score: tfScore, comment: parsed.criteria?.taskFulfillment?.comment || '' },
          organization: { score: orgScore, comment: parsed.criteria?.organization?.comment || '' },
          vocabulary: { score: vocScore, comment: parsed.criteria?.vocabulary?.comment || '' },
          grammar: { score: grScore, comment: parsed.criteria?.grammar?.comment || '' },
        },
        overallFeedback: parsed.overallFeedback || '',
        grammarCorrections: Array.isArray(parsed.grammarCorrections) ? parsed.grammarCorrections : [],
        vocabularyUpgrades: Array.isArray(parsed.vocabularyUpgrades) ? parsed.vocabularyUpgrades : [],
      });
    } catch (error) {
      console.error('Writing evaluation error:', error);
      const message = error instanceof Error ? error.message : 'Lỗi máy chủ chấm điểm Writing.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VSTEP server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
