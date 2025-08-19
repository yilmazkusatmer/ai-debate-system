/**
 * SSML Processor for converting text with markup to speech-friendly format
 */
export class SSMLProcessor {
  constructor() {
    this.pauseMap = {
      'short': '300ms',
      'medium': '500ms',
      'long': '800ms'
    };
  }

  /**
   * Convert text with markup to SSML
   */
  textToSSML(text, language = 'de-DE') {
    try {
      let ssmlText = text;
      
      // Convert pause markups
      ssmlText = this.convertPauses(ssmlText);
      
      // Convert emphasis markups
      ssmlText = this.convertEmphasis(ssmlText);
      
      // Convert speech rate markups
      ssmlText = this.convertSpeechRate(ssmlText);
      
      // Convert volume markups
      ssmlText = this.convertVolume(ssmlText);
      
      // Wrap in SSML speak tag with correct language
      ssmlText = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${language}">${ssmlText}</speak>`;
      
      return ssmlText;
      
    } catch (error) {
      console.error('SSML processing error:', error);
      // Return plain text if SSML processing fails
      return this.stripMarkup(text);
    }
  }

  /**
   * Convert pause markups to SSML breaks
   */
  convertPauses(text) {
    // Convert [pause 400ms] to <break time="400ms"/>
    text = text.replace(/\[pause\s+(\d+)ms\]/g, '<break time="$1ms"/>');
    
    // Convert named pauses
    text = text.replace(/\[pause\s+(short|medium|long)\]/g, (match, duration) => {
      return `<break time="${this.pauseMap[duration]}"/>`;
    });
    
    return text;
  }

  /**
   * Convert emphasis markups
   */
  convertEmphasis(text) {
    // Convert **text** to <emphasis level="moderate">text</emphasis>
    text = text.replace(/\*\*(.*?)\*\*/g, '<emphasis level="moderate">$1</emphasis>');
    
    // Convert *text* to <emphasis level="reduced">text</emphasis>
    text = text.replace(/\*(.*?)\*/g, '<emphasis level="reduced">$1</emphasis>');
    
    // Convert explicit emphasis markup
    text = text.replace(/\[emphasis\s+(strong|moderate|reduced)\](.*?)\[\/emphasis\]/g, 
      '<emphasis level="$1">$2</emphasis>');
    
    return text;
  }

  /**
   * Convert speech rate markups
   */
  convertSpeechRate(text) {
    // Convert [fast]text[/fast] to <prosody rate="fast">text</prosody>
    text = text.replace(/\[fast\](.*?)\[\/fast\]/g, '<prosody rate="fast">$1</prosody>');
    text = text.replace(/\[slow\](.*?)\[\/slow\]/g, '<prosody rate="slow">$1</prosody>');
    
    // Convert percentage rates
    text = text.replace(/\[rate\s+(\d+)%\](.*?)\[\/rate\]/g, '<prosody rate="$1%">$2</prosody>');
    
    return text;
  }

  /**
   * Convert volume markups
   */
  convertVolume(text) {
    // Convert [loud]text[/loud] to <prosody volume="loud">text</prosody>
    text = text.replace(/\[loud\](.*?)\[\/loud\]/g, '<prosody volume="loud">$1</prosody>');
    text = text.replace(/\[soft\](.*?)\[\/soft\]/g, '<prosody volume="soft">$1</prosody>');
    
    return text;
  }

  /**
   * Strip all markup and return plain text
   */
  stripMarkup(text) {
    return text
      .replace(/\[pause[^\]]*\]/g, ', ')
      .replace(/\[(fast|slow|loud|soft|emphasis[^\]]*)\]/g, '')
      .replace(/\[\/[^\]]*\]/g, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/<[^>]*>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Validate SSML syntax
   */
  validateSSML(ssmlText) {
    try {
      // Basic validation - check for balanced tags
      const openTags = (ssmlText.match(/<[^\/][^>]*>/g) || []).length;
      const closeTags = (ssmlText.match(/<\/[^>]*>/g) || []).length;
      const selfClosingTags = (ssmlText.match(/<[^>]*\/>/g) || []).length;
      
      // For self-closing tags, they count as both open and close
      return openTags === closeTags + selfClosingTags;
      
    } catch (error) {
      console.error('SSML validation error:', error);
      return false;
    }
  }

  /**
   * Add natural pauses for better speech flow
   */
  addNaturalPauses(text) {
    // Add short pauses after commas
    text = text.replace(/,(\s+)/g, ',<break time="200ms"/>$1');
    
    // Add medium pauses after periods
    text = text.replace(/\.(\s+)/g, '.<break time="400ms"/>$1');
    
    // Add short pauses after question marks and exclamation marks
    text = text.replace(/([?!])(\s+)/g, '$1<break time="300ms"/>$2');
    
    return text;
  }

  /**
   * Process text for more natural speech
   */
  enhanceForSpeech(text) {
    // Add natural pauses
    text = this.addNaturalPauses(text);
    
    // Convert numbers to words (basic implementation)
    text = this.convertNumbersToWords(text);
    
    // Handle abbreviations
    text = this.expandAbbreviations(text);
    
    return text;
  }

  /**
   * Convert simple numbers to words (basic German implementation)
   */
  convertNumbersToWords(text) {
    const numberMap = {
      '0': 'null',
      '1': 'eins',
      '2': 'zwei',
      '3': 'drei',
      '4': 'vier',
      '5': 'fünf',
      '6': 'sechs',
      '7': 'sieben',
      '8': 'acht',
      '9': 'neun',
      '10': 'zehn'
    };
    
    // Replace single digits and small numbers
    Object.entries(numberMap).forEach(([number, word]) => {
      const regex = new RegExp(`\\b${number}\\b`, 'g');
      text = text.replace(regex, word);
    });
    
    return text;
  }

  /**
   * Expand common German abbreviations
   */
  expandAbbreviations(text) {
    const abbreviations = {
      'z.B.': 'zum Beispiel',
      'd.h.': 'das heißt',
      'u.a.': 'unter anderem',
      'etc.': 'et cetera',
      'usw.': 'und so weiter',
      'bzw.': 'beziehungsweise',
      'ggf.': 'gegebenenfalls'
    };
    
    Object.entries(abbreviations).forEach(([abbr, expansion]) => {
      const regex = new RegExp(`\\b${abbr.replace('.', '\\.')}`, 'g');
      text = text.replace(regex, expansion);
    });
    
    return text;
  }

  /**
   * Create SSML for different emotional tones
   */
  applyEmotionalTone(text, tone = 'neutral') {
    const toneSettings = {
      excited: {
        rate: 'fast',
        volume: 'loud',
        emphasis: 'strong'
      },
      calm: {
        rate: 'slow',
        volume: 'medium',
        emphasis: 'reduced'
      },
      assertive: {
        rate: 'medium',
        volume: 'loud',
        emphasis: 'moderate'
      },
      questioning: {
        rate: 'medium',
        volume: 'medium',
        emphasis: 'moderate'
      }
    };
    
    if (tone === 'neutral' || !toneSettings[tone]) {
      return text;
    }
    
    const settings = toneSettings[tone];
    return `<prosody rate="${settings.rate}" volume="${settings.volume}">
      <emphasis level="${settings.emphasis}">${text}</emphasis>
    </prosody>`;
  }
}
