# AI Web Translator Chrome Extension

A powerful Chrome extension that translates web pages to Persian using AI models through OpenRouter API while preserving the original design and layout.

## Features

- 🌐 **AI-Powered Translation**: Uses advanced AI models (Claude, GPT, Llama) via OpenRouter
- 🎨 **Design Preservation**: Maintains original website layout and styling
- 🗣️ **Multi-Language Support**: Detects and translates from English, German, Italian, French, Spanish, and more
- ⚡ **Smart Translation**: Contextual and meaningful translations to Persian
- 🔄 **Restore Functionality**: Easily restore original text
- 💾 **Settings Persistence**: Saves your preferences

## Installation

1. Download or clone this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the extension folder
5. The extension icon will appear in your Chrome toolbar

## Setup

1. **Get OpenRouter API Key**:
   - Visit [OpenRouter.ai](https://openrouter.ai/)
   - Sign up for an account
   - Generate an API key
   - Add credits to your account

2. **Configure Extension**:
   - Click the extension icon in Chrome toolbar
   - Enter your OpenRouter API key
   - Select your preferred AI model
   - Choose source language (or use auto-detect)

## Usage

1. **Navigate** to any website you want to translate
2. **Click** the extension icon
3. **Click** "Start Translation" button
4. **Wait** for the AI to translate the page content
5. **Use** "Restore Original" to revert back to original text

## Supported AI Models

- **Claude 3 Haiku** - Fast and economical
- **Claude 3 Sonnet** - Balanced performance
- **GPT-3.5 Turbo** - Quick translations
- **GPT-4** - Highest quality
- **Llama 2 70B** - Open source alternative

## Supported Languages

- Auto-detect source language
- English, German, Italian, French, Spanish
- Portuguese, Russian, Chinese, Japanese
- Korean, Arabic, and more

## File Structure

```
webTranslator/
├── manifest.json          # Extension configuration
├── popup.html             # Extension popup interface
├── popup.js               # Popup functionality
├── content.js             # Page content manipulation
├── content.css            # Translation visual effects
├── background.js          # Background service worker
├── icons/                 # Extension icons
└── README.md              # This file
```

## Technical Details

- **Manifest V3** compatible
- **Content Scripts** for page manipulation
- **Chrome Storage API** for settings persistence
- **OpenRouter API** integration
- **Batch processing** for efficient translation
- **DOM manipulation** while preserving structure

## Privacy & Security

- API key stored locally in Chrome storage
- No data sent to third parties except OpenRouter
- Original page content preserved
- No tracking or analytics

## Development

To modify or enhance the extension:

1. Edit the relevant files
2. Reload the extension in `chrome://extensions/`
3. Test on various websites
4. Submit pull requests for improvements

## Troubleshooting

**Translation not working?**
- Check your API key is correct
- Ensure you have credits in OpenRouter account
- Try a different AI model
- Check browser console for errors

**Design broken?**
- Use "Restore Original" button
- Refresh the page
- Report the issue with website URL

## Cost Considerations

Translation costs depend on:
- Chosen AI model (Haiku is cheapest)
- Amount of text on page
- OpenRouter pricing structure

Typical costs are very low (few cents per page).

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - feel free to modify and distribute.

## Support

For issues or questions:
- Check the troubleshooting section
- Review Chrome extension console logs
- Open an issue in the repository

---

**Enjoy translating the web with AI! 🌐✨**
