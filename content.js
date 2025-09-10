// Content script for web page translation
class WebTranslator {
    constructor() {
        this.isTranslating = false;
        this.translationQueue = [];
        this.originalTexts = new Map();
        this.settings = null;
        this.processedElements = new Set();
        this.progressIndicator = null;
        this.totalElements = 0;
        this.translatedElements = 0;
        this.isDragging = false;
        this.dragOffset = { x: 0, y: 0 };
        
        this.init();
    }

    init() {
        // Listen for messages from popup and background script
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            console.log('Content script received message:', request);
            this.handleMessage(request, sender, sendResponse);
            return true; // Keep the message channel open for async responses
        });

        console.log('Web Translator initialized');
    }

    async handleMessage(request, sender, sendResponse) {
        try {
            switch (request.action) {
                case 'startTranslation':
                    await this.startTranslation(request.settings);
                    sendResponse({ success: true });
                    break;
                
                case 'stopTranslation':
                    this.stopTranslation();
                    sendResponse({ success: true });
                    break;
                
                case 'restoreOriginal':
                    this.restoreOriginal();
                    sendResponse({ success: true });
                    break;
                
                case 'translateSelection':
                    await this.translateSelectedText(request.text);
                    sendResponse({ success: true });
                    break;
                
                case 'getStatus':
                    sendResponse({ 
                        status: this.isTranslating ? 'Translation in progress...' : 'Ready',
                        type: this.isTranslating ? 'info' : 'success'
                    });
                    break;
                
                default:
                    sendResponse({ error: 'Unknown action' });
            }
        } catch (error) {
            console.error('Error handling message:', error);
            sendResponse({ error: error.message });
        }
    }

    async startTranslation(settings) {
        if (this.isTranslating) {
            console.log('Translation already in progress');
            return;
        }

        this.settings = settings;
        this.isTranslating = true;
        this.processedElements.clear();
        this.translatedElements = 0;

        console.log('Starting translation with settings:', settings);

        try {
            // Find all text elements that need translation
            const textElements = this.findTranslatableElements();
            this.totalElements = textElements.length;
            console.log(`Found ${textElements.length} elements to translate`);

            if (textElements.length === 0) {
                this.showNotification('No translatable text found on this page', 'info');
                this.isTranslating = false;
                return;
            }

            // Show progress indicator
            this.showProgressIndicator();

            // Process elements in batches to avoid overwhelming the API
            const batchSize = 5;
            for (let i = 0; i < textElements.length; i += batchSize) {
                if (!this.isTranslating) break;

                const batch = textElements.slice(i, i + batchSize);
                await this.translateBatch(batch);
                
                this.updateProgress();
                
                // Small delay between batches to avoid rate limiting
                await this.delay(500);
            }

            this.hideProgressIndicator();
            this.showNotification(`Translation completed! ${this.translatedElements} elements translated.`, 'success');
            console.log('Translation completed');
        } catch (error) {
            console.error('Translation error:', error);
            this.hideProgressIndicator();
            this.showNotification('Translation failed. Please check your API key and try again.', 'error');
        } finally {
            this.isTranslating = false;
        }
    }

    stopTranslation() {
        this.isTranslating = false;
        this.hideProgressIndicator();
        this.showNotification('Translation stopped', 'info');
        console.log('Translation stopped');
    }

    restoreOriginal() {
        console.log('Restoring original text');
        
        this.originalTexts.forEach((originalText, element) => {
            if (element && element.parentNode) {
                element.textContent = originalText;
                element.classList.remove('translator-completed', 'translator-translating');
            }
        });

        this.originalTexts.clear();
        this.processedElements.clear();
        this.hideProgressIndicator();
        this.showNotification('Original text restored', 'success');
    }

    findTranslatableElements() {
        const elements = [];
        const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT,
            {
                acceptNode: (node) => {
                    // Skip scripts, styles, and other non-visible elements
                    const parent = node.parentElement;
                    if (!parent) return NodeFilter.FILTER_REJECT;
                    
                    const tagName = parent.tagName.toLowerCase();
                    if (['script', 'style', 'noscript', 'iframe', 'object', 'embed'].includes(tagName)) {
                        return NodeFilter.FILTER_REJECT;
                    }

                    // Skip if already processed
                    if (this.processedElements.has(parent)) {
                        return NodeFilter.FILTER_REJECT;
                    }

                    // Only process text nodes with meaningful content
                    const text = node.textContent.trim();
                    if (text.length < 3) return NodeFilter.FILTER_REJECT;
                    
                    // Skip numbers, URLs, and other non-translatable content
                    if (/^[\d\s\.\,\-\+\(\)]+$/.test(text)) return NodeFilter.FILTER_REJECT;
                    if (/^https?:\/\//.test(text)) return NodeFilter.FILTER_REJECT;
                    
                    return NodeFilter.FILTER_ACCEPT;
                }
            }
        );

        let node;
        while (node = walker.nextNode()) {
            const parent = node.parentElement;
            if (parent && !this.processedElements.has(parent)) {
                elements.push(parent);
                this.processedElements.add(parent);
            }
        }

        return elements;
    }

    async translateBatch(elements) {
        const textsToTranslate = elements.map(el => el.textContent.trim());
        
        // Add visual indication that these elements are being translated
        elements.forEach(el => el.classList.add('translator-translating'));
        
        try {
            const translations = await this.translateTexts(textsToTranslate);
            
            // Apply translations
            elements.forEach((element, index) => {
                element.classList.remove('translator-translating');
                
                if (translations[index] && translations[index] !== textsToTranslate[index]) {
                    // Store original text before replacing
                    this.originalTexts.set(element, element.textContent);
                    element.textContent = translations[index];
                    element.classList.add('translator-completed');
                    this.translatedElements++;
                }
            });
            
        } catch (error) {
            console.error('Batch translation error:', error);
            // Remove translating indicator on error
            elements.forEach(el => el.classList.remove('translator-translating'));
        }
    }

    async translateTexts(texts) {
        const sourceLanguage = this.settings.sourceLanguage === 'auto' ? 'the source language' : this.settings.sourceLanguage;
        
        const prompt = `You are a professional translator. Translate the following texts from ${sourceLanguage} to Persian (Farsi). 
        
IMPORTANT RULES:
1. Maintain the original meaning and context
2. Keep the tone appropriate (formal, informal, technical, etc.)
3. Preserve any formatting or special characters
4. Return ONLY the translated texts, separated by "|||" 
5. If a text is already in Persian, return it unchanged
6. For proper nouns, brands, or technical terms, keep them in original language if commonly used that way in Persian

Texts to translate:
${texts.map((text, i) => `${i + 1}. ${text}`).join('\n')}

Return the translations in the same order, separated by "|||":`;

        try {
            const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.settings.apiKey}`,
                    'Content-Type': 'application/json',
                    'HTTP-Referer': window.location.origin,
                    'X-Title': 'AI Web Translator Extension'
                },
                body: JSON.stringify({
                    model: this.settings.model,
                    messages: [
                        {
                            role: 'user',
                            content: prompt
                        }
                    ],
                    temperature: 0.3,
                    max_tokens: 4000
                })
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error('API Response:', errorText);
                throw new Error(`API request failed: ${response.status} - ${response.statusText}`);
            }

            const data = await response.json();
            
            if (data.error) {
                throw new Error(`API error: ${data.error.message || data.error}`);
            }

            if (!data.choices || !data.choices[0] || !data.choices[0].message) {
                throw new Error('Invalid response format from API');
            }

            const translatedText = data.choices[0].message.content.trim();
            const translations = translatedText.split('|||').map(t => t.trim());
            
            // Ensure we have the same number of translations as input texts
            while (translations.length < texts.length) {
                translations.push(texts[translations.length]);
            }
            
            return translations.slice(0, texts.length);
            
        } catch (error) {
            console.error('Translation API error:', error);
            
            // Provide more specific error messages
            if (error.message.includes('401')) {
                throw new Error('Invalid API key. Please check your OpenRouter API key.');
            } else if (error.message.includes('429')) {
                throw new Error('Rate limit exceeded. Please wait a moment and try again.');
            } else if (error.message.includes('insufficient_quota')) {
                throw new Error('Insufficient credits. Please add credits to your OpenRouter account.');
            } else {
                throw error;
            }
        }
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    showProgressIndicator() {
        this.hideProgressIndicator(); // Remove any existing indicator
        
        this.progressIndicator = document.createElement('div');
        this.progressIndicator.className = 'translator-progress';
        this.progressIndicator.innerHTML = `
            <div>🌐 Translating... 0/${this.totalElements}</div>
        `;
        document.body.appendChild(this.progressIndicator);
    }

    updateProgress() {
        if (this.progressIndicator) {
            this.progressIndicator.innerHTML = `
                <div>🌐 Translating... ${this.translatedElements}/${this.totalElements}</div>
            `;
        }
    }

    hideProgressIndicator() {
        if (this.progressIndicator && this.progressIndicator.parentNode) {
            this.progressIndicator.parentNode.removeChild(this.progressIndicator);
            this.progressIndicator = null;
        }
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `translator-progress ${type}`;
        notification.style.background = type === 'success' ? 'linear-gradient(135deg, #4CAF50, #45a049)' :
                                      type === 'error' ? 'linear-gradient(135deg, #f44336, #da190b)' :
                                      'linear-gradient(135deg, #2196F3, #1976D2)';
        notification.innerHTML = `<div>${message}</div>`;
        
        document.body.appendChild(notification);
        
        // Auto-remove after 3 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 3000);
    }

    async translateSelectedText(selectedText) {
        try {
            console.log('Translating selected text:', selectedText);
            
            // Get stored settings
            const settings = await chrome.storage.sync.get(['apiKey', 'model', 'sourceLanguage']);
            console.log('Retrieved settings:', settings);
            
            if (!settings.apiKey) {
                this.showSelectionPopup(selectedText, 'Please configure your API key in the extension popup first.', 'error');
                return;
            }

            // Set default values if not configured
            this.settings = {
                apiKey: settings.apiKey,
                model: settings.model || 'anthropic/claude-3-haiku',
                sourceLanguage: settings.sourceLanguage || 'auto'
            };

            console.log('Using settings for translation:', this.settings);

            // Show loading popup
            this.showSelectionPopup(selectedText, '🔄 Translating...', 'loading');

            // Translate the text using the same method as full page translation
            const translations = await this.translateTexts([selectedText]);
            
            if (translations && translations[0] && translations[0] !== selectedText) {
                // Show translation popup
                this.showSelectionPopup(selectedText, translations[0], 'success');
            } else {
                this.showSelectionPopup(selectedText, 'No translation needed or text already in Persian.', 'info');
            }

        } catch (error) {
            console.error('Selection translation error:', error);
            this.showSelectionPopup(selectedText, `Translation failed: ${error.message}`, 'error');
        }
    }

    showSelectionPopup(originalText, translatedText, type) {
        // Remove any existing popup
        this.removeSelectionPopup();

        // Get selection position
        const selection = window.getSelection();
        if (selection.rangeCount === 0) return;

        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();

        // Create popup
        const popup = document.createElement('div');
        popup.id = 'translator-selection-popup';
        popup.className = `translator-selection-popup ${type}`;
        
        popup.innerHTML = `
            <div class="popup-header">
                <span class="popup-title">🌐 AI Translator</span>
                <button class="popup-close" onclick="document.getElementById('translator-selection-popup').remove()">×</button>
            </div>
            <div class="popup-content">
                <div class="original-text">
                    <strong>Original:</strong><br>
                    <span>${originalText}</span>
                </div>
                <div class="translated-text">
                    <strong>Persian:</strong><br>
                    <span>${translatedText}</span>
                </div>
            </div>
        `;

        // Position popup
        popup.style.position = 'absolute';
        popup.style.left = `${rect.left + window.scrollX}px`;
        popup.style.top = `${rect.bottom + window.scrollY + 10}px`;
        popup.style.zIndex = '10001';

        document.body.appendChild(popup);

        // Add drag functionality after popup is added to DOM
        const header = popup.querySelector('.popup-header');
        if (header) {
            header.addEventListener('mousedown', this.startDrag.bind(this));
        }

        // Auto-close on click outside (with delay to allow drag setup)
        setTimeout(() => {
            document.addEventListener('click', this.handleOutsideClick.bind(this), { once: true });
        }, 200);

        // Optional: Auto-close after 30 seconds (much longer) - uncomment if desired
        // setTimeout(() => {
        //     this.removeSelectionPopup();
        // }, 30000);
    }

    handleOutsideClick(event) {
        // Don't close if we're in the middle of dragging
        if (this.isDragging) {
            // Re-add the listener for later
            setTimeout(() => {
                document.addEventListener('click', this.handleOutsideClick.bind(this), { once: true });
            }, 10);
            return;
        }
        
        const popup = document.getElementById('translator-selection-popup');
        if (popup && !popup.contains(event.target)) {
            this.removeSelectionPopup();
        } else {
            // Re-add the listener if the click was inside the popup
            setTimeout(() => {
                document.addEventListener('click', this.handleOutsideClick.bind(this), { once: true });
            }, 10);
        }
    }

    removeSelectionPopup() {
        const popup = document.getElementById('translator-selection-popup');
        if (popup) {
            popup.remove();
        }
    }

    startDrag(event) {
        event.preventDefault();
        event.stopPropagation();
        this.isDragging = true;
        
        const popup = document.getElementById('translator-selection-popup');
        if (!popup) return;

        const rect = popup.getBoundingClientRect();
        this.dragOffset.x = event.clientX - rect.left;
        this.dragOffset.y = event.clientY - rect.top;

        // Bind the methods to preserve 'this' context
        this.boundDrag = this.drag.bind(this);
        this.boundStopDrag = this.stopDrag.bind(this);

        // Add event listeners for dragging
        document.addEventListener('mousemove', this.boundDrag);
        document.addEventListener('mouseup', this.boundStopDrag);
        
        // Prevent text selection during drag
        document.body.style.userSelect = 'none';
        popup.style.cursor = 'grabbing';
    }

    drag(event) {
        if (!this.isDragging) return;
        
        event.preventDefault();
        const popup = document.getElementById('translator-selection-popup');
        if (!popup) return;

        const newX = event.clientX - this.dragOffset.x;
        const newY = event.clientY - this.dragOffset.y;

        // Keep popup within viewport bounds
        const maxX = window.innerWidth - popup.offsetWidth;
        const maxY = window.innerHeight - popup.offsetHeight;
        
        const constrainedX = Math.max(0, Math.min(newX, maxX));
        const constrainedY = Math.max(0, Math.min(newY, maxY));

        popup.style.left = `${constrainedX + window.scrollX}px`;
        popup.style.top = `${constrainedY + window.scrollY}px`;
    }

    stopDrag(event) {
        this.isDragging = false;
        
        const popup = document.getElementById('translator-selection-popup');
        if (popup) {
            popup.style.cursor = '';
        }
        
        // Remove event listeners using the bound methods
        if (this.boundDrag) {
            document.removeEventListener('mousemove', this.boundDrag);
        }
        if (this.boundStopDrag) {
            document.removeEventListener('mouseup', this.boundStopDrag);
        }
        
        // Restore text selection
        document.body.style.userSelect = '';
        
        // Re-enable outside click after a small delay to prevent immediate closure
        setTimeout(() => {
            document.addEventListener('click', this.handleOutsideClick.bind(this), { once: true });
        }, 150);
    }
}

// Initialize the translator when the content script loads
if (typeof window !== 'undefined' && !window.webTranslator) {
    window.webTranslator = new WebTranslator();
    console.log('WebTranslator initialized successfully');
} else if (window.webTranslator) {
    console.log('WebTranslator already exists');
}
