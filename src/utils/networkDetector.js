// Network detection and monitoring
class NetworkDetector {
    constructor() {
        this.isOnline = navigator.onLine;
        this.listeners = [];
        this.init();
    }

    init() {
        window.addEventListener('online', () => this.handleOnline());
        window.addEventListener('offline', () => this.handleOffline());
    }

    handleOnline() {
        this.isOnline = true;
        this.notifyListeners('online');
    }

    handleOffline() {
        this.isOnline = false;
        this.notifyListeners('offline');
    }

    addListener(callback) {
        this.listeners.push(callback);
    }

    removeListener(callback) {
        this.listeners = this.listeners.filter(l => l !== callback);
    }

    notifyListeners(status) {
        this.listeners.forEach(callback => callback(status));
    }

    getStatus() {
        return this.isOnline ? 'online' : 'offline';
    }
}

export const networkDetector = new NetworkDetector();
export default networkDetector;
