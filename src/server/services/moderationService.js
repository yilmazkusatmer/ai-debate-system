import OpenAI from 'openai';
import config from '../../../config.js';

export class ModerationService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: config.openai.apiKey
    });
    
    // Language-specific fallback replacement texts for different violation types
    this.replacementTexts = {
      'de-DE': {
        hate: 'Ich denke, wir sollten respektvoll miteinander diskutieren.',
        harassment: 'Lass uns bei sachlichen Argumenten bleiben.',
        violence: 'Das führt uns vom Thema weg. Zurück zur Diskussion.',
        'self-harm': 'Konzentrieren wir uns auf die positiven Aspekte.',
        sexual: 'Das gehört nicht zu unserem Diskussionsthema.',
        default: 'Entschuldigung, ich formuliere das anders.'
      },
      'en-US': {
        hate: 'I think we should discuss this respectfully.',
        harassment: 'Let\'s stick to factual arguments.',
        violence: 'That leads us off topic. Back to the discussion.',
        'self-harm': 'Let\'s focus on the positive aspects.',
        sexual: 'That\'s not part of our discussion topic.',
        default: 'Sorry, let me phrase that differently.'
      },
      'fr-FR': {
        hate: 'Je pense que nous devrions en discuter respectueusement.',
        harassment: 'Restons-en aux arguments factuels.',
        violence: 'Cela nous éloigne du sujet. Revenons à la discussion.',
        'self-harm': 'Concentrons-nous sur les aspects positifs.',
        sexual: 'Cela ne fait pas partie de notre sujet de discussion.',
        default: 'Désolé, laissez-moi formuler cela différemment.'
      },
      'it-IT': {
        hate: 'Penso che dovremmo discuterne rispettosamente.',
        harassment: 'Atteniamoci agli argomenti fattuali.',
        violence: 'Questo ci porta fuori tema. Torniamo alla discussione.',
        'self-harm': 'Concentriamoci sugli aspetti positivi.',
        sexual: 'Non fa parte del nostro argomento di discussione.',
        default: 'Scusami, lascia che lo formuli diversamente.'
      },
      'tr-TR': {
        hate: 'Bunu saygılı bir şekilde tartışmalıyız.',
        harassment: 'Olgusal argümanlara odaklanalım.',
        violence: 'Bu bizi konudan uzaklaştırıyor. Tartışmaya geri dönelim.',
        'self-harm': 'Pozitif yönlere odaklanalım.',
        sexual: 'Bu tartışma konumuzun parçası değil.',
        default: 'Özür dilerim, bunu farklı bir şekilde ifade edeyim.'
      }
    };
  }

  /**
   * Check content using OpenAI moderation API
   */
  async check(text, language = 'de-DE') {
    try {
      // Skip empty or very short texts
      if (!text || text.trim().length < 3) {
        return { safe: true, text: text };
      }

      const response = await this.openai.moderations.create({
        input: text
      });

      const result = response.results[0];
      
      if (result.flagged) {
        console.warn('Content flagged by moderation:', {
          categories: result.categories,
          categoryScores: result.category_scores,
          language: language
        });
        
        const violationType = this.getViolationType(result.categories);
        const languageTexts = this.replacementTexts[language] || this.replacementTexts['de-DE'];
        const replacement = languageTexts[violationType] || languageTexts.default;
        
        return {
          safe: false,
          flagged: true,
          categories: result.categories,
          replacement: replacement,
          originalText: text
        };
      }

      return {
        safe: true,
        flagged: false,
        text: text
      };

    } catch (error) {
      console.error('Moderation service error:', error);
      
      // If moderation fails, apply basic local filtering
      return this.basicLocalModeration(text, language);
    }
  }

  /**
   * Get the primary violation type from categories
   */
  getViolationType(categories) {
    // Priority order for violation types
    const priorityOrder = ['violence', 'hate', 'harassment', 'sexual', 'self-harm'];
    
    for (const type of priorityOrder) {
      if (categories[type] || categories[`${type}/threatening`]) {
        return type;
      }
    }
    
    return 'default';
  }

  /**
   * Basic local moderation as fallback
   */
  basicLocalModeration(text, language = 'de-DE') {
    try {
      // Simple keyword-based filtering for German content
      const problematicPatterns = [
        /\b(idiot|dumm|blöd|scheiß)\w*/gi,
        /\b(hass|gewalt|krieg)\w*/gi
        // Add more patterns as needed
      ];

      let filteredText = text;
      let flagged = false;

      for (const pattern of problematicPatterns) {
        if (pattern.test(text)) {
          flagged = true;
          filteredText = text.replace(pattern, '[...]');
        }
      }

      if (flagged) {
        const languageTexts = this.replacementTexts[language] || this.replacementTexts['de-DE'];
        return {
          safe: false,
          flagged: true,
          replacement: languageTexts.default,
          originalText: text,
          method: 'local'
        };
      }

      return {
        safe: true,
        flagged: false,
        text: text,
        method: 'local'
      };

    } catch (error) {
      console.error('Local moderation error:', error);
      
      // If everything fails, allow the content but log it
      console.warn('Moderation completely failed, allowing content:', text.substring(0, 100));
      return {
        safe: true,
        flagged: false,
        text: text,
        method: 'fallback'
      };
    }
  }

  /**
   * Check multiple texts in batch
   */
  async checkBatch(texts) {
    try {
      const promises = texts.map(text => this.check(text));
      return await Promise.all(promises);
    } catch (error) {
      console.error('Batch moderation error:', error);
      // Return individual checks as fallback
      const results = [];
      for (const text of texts) {
        results.push(await this.check(text));
      }
      return results;
    }
  }

  /**
   * Get context-appropriate replacement text
   */
  getContextualReplacement(speaker, violationType) {
    const contextualReplacements = {
      A: { // Female, optimistic speaker
        hate: 'Ich glaube, wir können das konstruktiver betrachten.',
        harassment: 'Lass uns lieber bei den Fakten bleiben.',
        violence: 'Das bringt uns nicht weiter. Schauen wir auf die Lösungen.',
        default: 'Entschuldige, ich drücke mich anders aus.'
      },
      B: { // Male, structured speaker
        hate: 'Das führt die Diskussion in die falsche Richtung.',
        harassment: 'Konzentrieren wir uns auf sachliche Argumente.',
        violence: 'Ich denke, wir sollten analytischer herangehen.',
        default: 'Lassen Sie mich das anders formulieren.'
      }
    };

    const speakerReplacements = contextualReplacements[speaker];
    if (speakerReplacements && speakerReplacements[violationType]) {
      return speakerReplacements[violationType];
    }

    return this.replacementTexts[violationType] || this.replacementTexts.default;
  }

  /**
   * Enhanced check with speaker context
   */
  async checkWithContext(text, speaker = 'A') {
    const result = await this.check(text);
    
    if (!result.safe) {
      const violationType = result.categories ? this.getViolationType(result.categories) : 'default';
      result.replacement = this.getContextualReplacement(speaker, violationType);
    }
    
    return result;
  }

  /**
   * Pre-process text to remove obvious issues
   */
  preProcessText(text) {
    // Remove excessive punctuation
    text = text.replace(/[!]{3,}/g, '!!');
    text = text.replace(/[?]{3,}/g, '??');
    
    // Remove excessive capitalization
    text = text.replace(/[A-Z]{5,}/g, match => {
      return match.charAt(0) + match.slice(1).toLowerCase();
    });
    
    return text.trim();
  }

  /**
   * Check if moderation service is available
   */
  isAvailable() {
    return !!config.openai.apiKey && config.openai.apiKey !== 'your_openai_api_key_here';
  }

  /**
   * Get moderation statistics (for monitoring)
   */
  getStats() {
    // In a production system, this would track statistics
    return {
      totalChecks: 0,
      flaggedContent: 0,
      avgResponseTime: 0,
      lastCheck: null
    };
  }
}
