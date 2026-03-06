const { getDefaultConfig } = require('@expo/metro-config');
try {
    const config = getDefaultConfig(__dirname);
    console.log('Keys in config:', Object.keys(config));
    if (config.server) {
        console.log('Keys in config.server:', Object.keys(config.server));
    }
    // Check for deprecated keys deeply if possible, or just root
    console.log('Has javascript_logs?', 'javascript_logs' in config);
} catch (e) {
    console.error(e);
}
