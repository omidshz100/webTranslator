// Popup script for Chrome extension
class TranslatorPopup {
    constructor() {
        this.init();
    }

    async init() {
        await this.loadSettings();
        this.attachEventListeners();
        await this.updateStatus();
    }

    async loadSettings() {
        const settings = await chrome.storage.sync.get([
            'apiKey',
            'model',
            'sourceLanguage'
        ]);

        if (settings.apiKey) {
            document.getElementById('apiKey').value = settings.apiKey;
        }
        if (settings.model) {
            document.getElementById('model').value = settings.model;
        }
        if (settings.sourceLanguage) {
            document.getElementById('sourceLanguage').value = settings.sourceLanguage;
        }
    }

    async saveSettings() {
        const settings = {
            apiKey: document.getElementById('apiKey').value,
            model: document.getElementById('model').value,
            sourceLanguage: document.getElementById('sourceLanguage').value
        };

        await chrome.storage.sync.set(settings);
    }

    attachEventListeners() {
        document.getElementById('translateBtn').addEventListener('click', () => {
            this.startTranslation();
        });

        document.getElementById('stopBtn').addEventListener('click', () => {
            this.stopTranslation();
        });

        document.getElementById('restoreBtn').addEventListener('click', () => {
            this.restoreOriginal();
        });

        // Save settings when they change
        ['apiKey', 'model', 'sourceLanguage'].forEach(id => {
            document.getElementById(id).addEventListener('change', () => {
                this.saveSettings();
            });
        });
    }

    async startTranslation() {
        const apiKey = document.getElementById('apiKey').value;
        
        if (!apiKey) {
            this.showStatus('Please enter your OpenRouter API key', 'error');
            return;
        }

        await this.saveSettings();
        
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            this.showStatus('Starting translation...', 'info');
            
            await chrome.tabs.sendMessage(tab.id, {
                action: 'startTranslation',
                settings: {
                    apiKey: document.getElementById('apiKey').value,
                    model: document.getElementById('model').value,
                    sourceLanguage: document.getElementById('sourceLanguage').value
                }
            });

            this.showStatus('Translation in progress...', 'success');
            
        } catch (error) {
            console.error('Translation error:', error);
            this.showStatus('Error starting translation', 'error');
        }
    }

    async stopTranslation() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            await chrome.tabs.sendMessage(tab.id, {
                action: 'stopTranslation'
            });

            this.showStatus('Translation stopped', 'info');
            
        } catch (error) {
            console.error('Stop translation error:', error);
            this.showStatus('Error stopping translation', 'error');
        }
    }

    async restoreOriginal() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            await chrome.tabs.sendMessage(tab.id, {
                action: 'restoreOriginal'
            });

            this.showStatus('Original text restored', 'success');
            
        } catch (error) {
            console.error('Restore error:', error);
            this.showStatus('Error restoring text', 'error');
        }
    }

    async updateStatus() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            const response = await chrome.tabs.sendMessage(tab.id, {
                action: 'getStatus'
            });

            if (response && response.status) {
                this.showStatus(response.status, response.type || 'info');
            }
            
        } catch (error) {
            // Content script might not be loaded yet
            console.log('Could not get status:', error);
        }
    }

    showStatus(message, type) {
        const statusEl = document.getElementById('status');
        statusEl.textContent = message;
        statusEl.className = `status ${type}`;
        statusEl.classList.remove('hidden');

        // Auto-hide after 3 seconds for success/error messages
        if (type === 'success' || type === 'error') {
            setTimeout(() => {
                statusEl.classList.add('hidden');
            }, 3000);
        }
    }
}

// Password visibility toggle
function togglePasswordVisibility() {
    const passwordInput = document.getElementById('apiKey');
    const toggleBtn = document.querySelector('.toggle-password');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggleBtn.textContent = '🙈';
    } else {
        passwordInput.type = 'password';
        toggleBtn.textContent = '👁️';
    }
}

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new TranslatorPopup();
});
