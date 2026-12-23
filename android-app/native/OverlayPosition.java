package live.markchat.app;

/** Geometry independent of Android, shared by drag and rotation handling. */
final class OverlayPosition {
    static int clamp(int value, int screen, int size) {
        return Math.max(0, Math.min(value, Math.max(0, screen - size)));
    }
    static int edge(int x, int screen, int size) {
        int right = Math.max(0, screen - size);
        return x < right / 2 ? 0 : right;
    }
    private OverlayPosition() {}
}