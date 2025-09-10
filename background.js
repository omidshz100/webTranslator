// Background script for Chrome extension
chrome.runtime.onInstalled.addListener(() => {
    console.log('AI Web Translator extension installed');
    
    // Create context menu item
    chrome.contextMenus.create({
        id: "translateSelection",
        title: "🌐 Translate to Persian",
        contexts: ["selection"]
    });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId === "translateSelection" && info.selectionText) {
        try {
            // First, inject the content script if it's not already there
            await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files: ['content.js']
            });
            
            // Small delay to ensure content script is ready
            setTimeout(() => {
                // Send message to content script to show translation popup
                chrome.tabs.sendMessage(tab.id, {
                    action: "translateSelection",
                    text: info.selectionText
                }).catch(error => {
                    console.log('Could not send message to content script:', error);
                });
            }, 100);
            
        } catch (error) {
            console.error('Error injecting content script:', error);
        }
    }
});
