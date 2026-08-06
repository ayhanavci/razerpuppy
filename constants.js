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
        brightnessInterface: "razer.device.lighting.logo",
        brightnessGet: "getLogoBrightness",
        brightnessSet: "setLogoBrightness",
    },
    SCROLL: {
        interfaceSuffix: "scroll",
        methodPrefix: "Scroll",
        brightnessInterface: "razer.device.lighting.scroll",
        brightnessGet: "getScrollBrightness",
        brightnessSet: "setScrollBrightness",
    },
    CHROMA: {
        interfaceSuffix: "chroma",
        methodPrefix: "",
        brightnessInterface: "razer.device.lighting.brightness",
        brightnessGet: "getBrightness",
        brightnessSet: "setBrightness",
    },
    LEFT: {
        interfaceSuffix: "left",
        methodPrefix: "Left",
        brightnessInterface: "razer.device.lighting.left",
        brightnessGet: "getLeftBrightness",
        brightnessSet: "setLeftBrightness",
    },
    RIGHT: {
        interfaceSuffix: "right",
        methodPrefix: "Right",
        brightnessInterface: "razer.device.lighting.right",
        brightnessGet: "getRightBrightness",
        brightnessSet: "setRightBrightness",
    },
};