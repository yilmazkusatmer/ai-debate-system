import OpenAI from 'openai';
import config from '../../../config.js';

// All comments in English as requested
export class JudgeService {
  constructor() {
    this.enabled = true;
    try {
      this.openai = new OpenAI({ apiKey: config.openai.apiKey });
    } catch (err) {
      this.enabled = false;
      console.warn('JudgeService disabled (OpenAI init failed):', err?.message || err);
    }
  }

  async evaluateRound({ topic, round, speakerA, speakerB, language = 'de-DE' }) {
    if (!this.enabled) {
      return this.getDefaultScores();
    }

    const systemPrompt = this.getSystemPrompt(language);
    const userPrompt = this.buildUserPrompt({ topic, round, speakerA, speakerB });

    try {
      // Prefer o3-mini via responses API; minimal valid shape
      const result = await this.openai.responses.create({
        model: 'o3-mini',
        input: `${systemPrompt}\n\n${userPrompt}`,
        max_output_tokens: 180
      });

      const text = (result && result.output_text) ? result.output_text : '';
      const parsed = this.parseScores(text);
      if (parsed) return parsed;
      // Fallback to classic model if parsing failed
      return await this.fallbackChatJudge(systemPrompt, userPrompt);
    } catch (err) {
      console.warn('JudgeService o3-mini failed, trying fallback:', err?.message || err);
      try {
        return await this.fallbackChatJudge(systemPrompt, userPrompt);
      } catch (err2) {
        console.warn('JudgeService fallback failed, returning default scores:', err2?.message || err2);
        return this.getDefaultScores();
      }
    }
  }

  async fallbackChatJudge(systemPrompt, userPrompt) {
    const resp = await this.openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      max_tokens: 180,
      temperature: 0.2
    });
    const text = resp.choices?.[0]?.message?.content || '';
    return this.parseScores(text) || this.getDefaultScores();
  }

  getSystemPrompt(language) {
    // Keep it compact and deterministic
    return (
      'Du bist eine Jury aus Menschen. Bewerte beide Beiträge einer TV-Debatte ' +
      'auf einer Skala 0-10 in fünf Kriterien: Emotionalität, Kreativität, ' +
      'Überzeugungskraft, Humor, Rhetorische Stärke. Antworte NUR als kompaktes JSON mit diesem Schema: ' +
      '{"alexandra":{"emotionality":n,"creativity":n,"persuasiveness":n,"humor":n,"rhetoric":n,"total":n},' +
      '"benjamin":{"emotionality":n,"creativity":n,"persuasiveness":n,"humor":n,"rhetoric":n,"total":n}}'
    );
  }

  buildUserPrompt({ topic, round, speakerA, speakerB }) {
    return [
      `Thema: ${topic}`,
      `Runde: ${round}`,
      'Beitrag A (Alexandra):',
      speakerA?.response || '-',
      'Beitrag B (Benjamin):',
      speakerB?.response || '-',
      'Gib NUR JSON zurück.'
    ].join('\n');
  }

  parseScores(text) {
    if (!text) return null;
    try {
      // Extract first JSON block
      const match = text.match(/\{[\s\S]*\}/);
      const json = match ? match[0] : text;
      const data = JSON.parse(json);

      // Normalize keys and totals
      const norm = (s) => ({
        emotionality: this.num(s.emotionality),
        creativity: this.num(s.creativity),
        persuasiveness: this.num(s.persuasiveness),
        humor: this.num(s.humor),
        rhetoric: this.num(s.rhetoric)
      });

      const a = norm(data.alexandra || {});
      const b = norm(data.benjamin || {});

      a.total = this.clamp(a.emotionality + a.creativity + a.persuasiveness + a.humor + a.rhetoric, 0, 50);
      b.total = this.clamp(b.emotionality + b.creativity + b.persuasiveness + b.humor + b.rhetoric, 0, 50);

      return { alexandra: a, benjamin: b };
    } catch (_) {
      return null;
    }
  }

  num(v) {
    const n = Number(v);
    if (Number.isFinite(n)) return this.clamp(Math.round(n), 0, 10);
    return 5;
  }

  clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  getDefaultScores() {
    const base = { emotionality: 5, creativity: 5, persuasiveness: 5, humor: 5, rhetoric: 5 };
    return { alexandra: { ...base, total: 25 }, benjamin: { ...base, total: 25 } };
  }
}


