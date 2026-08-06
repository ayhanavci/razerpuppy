export const SCHEMA_BATTERY_DEVICE_SERIAL = "show-battery-device-serial";
export const SCHEMA_DPI_HOTKEY_DEVICE_SERIAL = "dpi-hotkey-device-serial";

export const SCHEMA_DPI_CHANGE_NOTIFICATON = "dpi-change-notification";
export const SCHEMA_SHOW_POWER_PERCENTAGE = "show-power-percentage";
export const SCHEMA_SHOW_HOVER_POWER = "show-hover-power";
export const SCHEMA_PERCENTAGE_FONT_SIZE = "percentage-font-size";

export const SETTINGS_CHANNELS_CHANGE_EVENT = "settings_changed_event";
export const ICON_SETTINGS = "preferences-system-symbolic";
export const ICON_MOUSE = "input-mouse-symbolic";
export const ICON_POWER = "battery-symbolic";
export const ICON_OPTIONS = "emblem-system-symbolic";
export const ICON_ABOUT = "help-about-symbolic";
export const ICON_RGB_LIGHTING = "display-brightness-symbolic";
export const CONFIG_FOLDER_NAME = "razer-puppy";
export const SETTINGS_FILE_NAME = "devices.json";
export const DEVICE_TYPE_MOUSE = "mouse";
export const LOG_DEVELOPMENT_ENABLED = false;

// Describes how to address one independently-lit RGB zone over DBus:
// its own lighting interface, the prefix its effect methods use on that
// interface (e.g. "Logo" -> setLogoStatic), and the (possibly different)
// interface/method names used for brightness.
export const LIGHTING_ZONES = {
    LOGO: {
        interfaceSuffix: "logo",
        methodPrefix: "Logo",
        label: "Logo",
        brightnessInterface: "razer.device.lighting.logo",
        brightnessGet: "getLogoBrightness",
        brightnessSet: "setLogoBrightness",
    },
    SCROLL: {
        interfaceSuffix: "scroll",
        methodPrefix: "Scroll",
        label: "Scroll Wheel",
        brightnessInterface: "razer.device.lighting.scroll",
        brightnessGet: "getScrollBrightness",
        brightnessSet: "setScrollBrightness",
    },
    CHROMA: {
        interfaceSuffix: "chroma",
        methodPrefix: "",
        label: "All LEDs",
        // Writes every LED at once rather than being an independent zone
        // — see the comment below. Drives visual separation from the
        // individually-addressable zones in prefsrgbpage.js.
        isBroadcast: true,
        // OpenRazer's own daemon labels this zone's effect methods "All
        // LEDs (partial support)" — on many devices it's a broadcast that
        // writes every LED (logo, scroll, backlight) at once, not an
        // independently-addressable zone, so setting it here will visibly
        // override whatever Logo/Scroll Wheel had configured.
        //
        // Root cause (confirmed against OpenRazer's kernel driver,
        // driver/razermouse_driver.c): the underlying protocol actually
        // supports a genuinely independent backlight target, BACKLIGHT_LED
        // (0x05), distinct from the ZERO_LED (0x00) broadcast used here,
        // LOGO_LED (0x04), and SCROLL_WHEEL_LED (0x01). Some mice (e.g.
        // Lancehead TE) expose that as a separate razer.device.lighting.
        // backlight DBus interface (see LIGHTING_ZONES.BACKLIGHT below).
        // Devices like the Basilisk V3 Pro 35K simply don't have any
        // 'backlight'-prefixed method in their daemon class's METHODS list
        // (daemon/openrazer_daemon/hardware/mouse.py) even though the
        // kernel driver could support it — that's an OpenRazer daemon gap
        // for this model, not something fixable from this extension. If
        // it's ever added upstream, enabling it here is just adding
        // LIGHTING_ZONES.BACKLIGHT to SUPPORTED_LIGHTING_ZONES below;
        // introspection will pick it up with no other code changes.
        description: "Sets every LED at once — overrides Logo and Scroll Wheel effects set individually below.",
        brightnessInterface: "razer.device.lighting.brightness",
        brightnessGet: "getBrightness",
        brightnessSet: "setBrightness",
    },
    // Not in SUPPORTED_LIGHTING_ZONES: no device currently exposes this via
    // OpenRazer's daemon (see the CHROMA comment above), but the interface
    // itself is a real, independently-addressable zone on devices that do
    // (e.g. Lancehead TE), so the descriptor is defined ready to use.
    BACKLIGHT: {
        interfaceSuffix: "backlight",
        methodPrefix: "Backlight",
        label: "Backlight",
        brightnessInterface: "razer.device.lighting.backlight",
        brightnessGet: "getBacklightBrightness",
        brightnessSet: "setBacklightBrightness",
    },
    LEFT: {
        interfaceSuffix: "left",
        methodPrefix: "Left",
        label: "Left Side",
        brightnessInterface: "razer.device.lighting.left",
        brightnessGet: "getLeftBrightness",
        brightnessSet: "setLeftBrightness",
    },
    RIGHT: {
        interfaceSuffix: "right",
        methodPrefix: "Right",
        label: "Right Side",
        brightnessInterface: "razer.device.lighting.right",
        brightnessGet: "getRightBrightness",
        brightnessSet: "setRightBrightness",
    },
};

// Zones the RGB Lighting page actually probes, fetches state for, and lets
// the user drive. LIGHTING_ZONES may describe more zones than are listed
// here; this list grows as UI support for each zone is added.
export const SUPPORTED_LIGHTING_ZONES = [
    LIGHTING_ZONES.CHROMA,
    LIGHTING_ZONES.LOGO,
    LIGHTING_ZONES.SCROLL,
];