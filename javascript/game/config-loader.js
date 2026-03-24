
// Config Loader — loads config.json synchronously before game starts
// All customization (company name, colors, categories, questions) lives in config.json

var gameConfig = null;

// Default config used if config.json fails to load
var DEFAULT_CONFIG = {
    companyName: "HMS Quize",
    gameTitle: "HMS QUIZE",
    playerRole: "SPILLER",
    pageTitle: "HMS Quize",
    colors: {
        primary: "#1E40AF",
        accent: "#3B82F6",
        light: "#60A5FA",
        quizBg: "0x0a1a3e",
        badge: "0x1E40AF",
        topBar: "0x3B82F6",
        titleStroke: "#0a1a3e"
    },
    categories: {
        electrical: "⚡ SIKKERHET",
        fall: "🪜 FALLSIKRING",
        confined: "🔲 TRANGE ROM",
        chemical: "☠ KJEMISK FARE",
        ppe: "🦺 VERNEUTSTYR",
        emergency: "🚨 NØDPROSEDYRER"
    },
    questions: []
};

// Load synchronously so config is available before Phaser initializes
(function() {
    try {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', './config.json', false); // synchronous
        xhr.send();
        if (xhr.status === 200) {
            gameConfig = JSON.parse(xhr.responseText);
            console.log('Config loaded for: ' + gameConfig.companyName);
        } else {
            throw new Error('HTTP ' + xhr.status);
        }
    } catch (err) {
        console.warn('Using default config: ' + err.message);
        gameConfig = DEFAULT_CONFIG;
    }
    // Set page title
    if (gameConfig.pageTitle) {
        document.title = gameConfig.pageTitle;
    }
})();

// Helper to parse hex color strings from config to Phaser-compatible integers
function configColor(colorStr) {
    if (typeof colorStr === 'number') return colorStr;
    if (typeof colorStr === 'string' && colorStr.startsWith('0x')) {
        return parseInt(colorStr, 16);
    }
    return parseInt(colorStr.replace('#', '0x'), 16);
}
