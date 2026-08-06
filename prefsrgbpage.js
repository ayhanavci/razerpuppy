import Adw from "gi://Adw";
import Gtk from "gi://Gtk";
import Gdk from 'gi://Gdk';
import * as Constants from "./constants.js";
import { gettext as _, } from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js";
import * as RazerDbusHandler from './razerdbushandler.js'

export const RgbPageHandler = class RgbPageHandler {
    constructor(razerpuppyPrefs) {
        this._razerpuppyPrefs = razerpuppyPrefs;
        this._window = razerpuppyPrefs._window;
        this._schema = razerpuppyPrefs.getSettings();
        this._added_device_serials = new Set();
        // One entry per zone group currently shown on the page, for the
        // currently selected device. Rebuilt from scratch on every device
        // selection change, since the set of zones (and their widgets)
        // varies per device.
        this._zone_groups = [];
    }
    createPage() {
        this._razer_dbus = new RazerDbusHandler.RazerDbusHandler();
        this._logoRgbPrefPage = new Adw.PreferencesPage();
        this._logoRgbPrefPage.title = _("RGB Lighting");
        this._logoRgbPrefPage.icon_name = Constants.ICON_RGB_LIGHTING;

        this._window.add(this._logoRgbPrefPage);

        this._deviceListGroup = new Adw.PreferencesGroup({ title: _("Select a device with RGB lighting") });
        this._logoRgbPrefPage.add(this._deviceListGroup);

        this._dropdowndevices = new Gtk.DropDown();
        this._combo_strings = new Gtk.StringList();
        this._dropdowndevices.set_model(this._combo_strings);

        this._dropdowndevices.set_margin_bottom(15);
        this._deviceListGroup.add(this._dropdowndevices);

        this._dropdowndevices.connect("notify::selected-item", (_dropdown, _spec) => {
            this.rebuildZoneGroups(this.getSelectedDevice());
        });
    }

    // Tears down the previous device's zone groups and builds one
    // Adw.PreferencesGroup per RGB zone the given device actually has, each
    // with its own effect dropdown, color pickers, and brightness slider —
    // all visible at once, no zone picker needed.
    rebuildZoneGroups(device) {
        for (const zone_group of this._zone_groups) {
            this._logoRgbPrefPage.remove(zone_group.group);
        }
        this._zone_groups = [];

        if (device === null) return;

        let visible_zones = Constants.SUPPORTED_LIGHTING_ZONES.filter(
            (zone) => device._lighting_zones[zone.interfaceSuffix]?.hasEffect);
        let needs_separator = visible_zones.some((zone) => zone.isBroadcast)
            && visible_zones.some((zone) => !zone.isBroadcast);
        let separator_added = false;

        for (const zone of visible_zones) {
            if (needs_separator && !separator_added && !zone.isBroadcast) {
                let separator = new Adw.PreferencesGroup({ title: _("Individual Zones") });
                this._zone_groups.push({ group: separator });
                this._logoRgbPrefPage.add(separator);
                separator_added = true;
            }
            let zone_group = this.buildZoneGroup(device, zone);
            this._zone_groups.push(zone_group);
            this._logoRgbPrefPage.add(zone_group.group);
        }
    }

    buildZoneGroup(device, zone) {
        let group = new Adw.PreferencesGroup({ title: zone.label });
        if (zone.description) {
            group.set_description(zone.description);
        }

        let dropdowneffects = new Gtk.DropDown();
        let combo_effect_strings = new Gtk.StringList();
        combo_effect_strings.append("Off");
        combo_effect_strings.append("Static");
        combo_effect_strings.append("Breath Single");
        combo_effect_strings.append("Breathe Dual");
        combo_effect_strings.append("Breathe Random");
        combo_effect_strings.append("Spectrum");
        combo_effect_strings.append("Reactive");
        dropdowneffects.set_model(combo_effect_strings);

        let pick_color_button1 = new Gtk.ColorDialogButton();
        pick_color_button1.set_dialog(new Gtk.ColorDialog());
        pick_color_button1.set_rgba(new Gdk.RGBA({ red: 0.0, green: 0.0, blue: 0.0, alpha: 1.0 }));

        let pick_color_button2 = new Gtk.ColorDialogButton();
        pick_color_button2.set_dialog(new Gtk.ColorDialog());
        pick_color_button2.set_rgba(new Gdk.RGBA({ red: 0.0, green: 0.0, blue: 0.0, alpha: 1.0 }));

        let colors_box = new Gtk.Box({
            orientation: Gtk.Orientation.HORIZONTAL,
            "spacing": 10,
            "margin-start": 0,
            "margin-end": 0,
            "margin-top": 0,
            "margin-bottom": 0,
        });
        colors_box.append(dropdowneffects);
        colors_box.append(pick_color_button1);
        colors_box.append(pick_color_button2);
        group.add(colors_box);

        let brightness_label = new Gtk.Label();
        brightness_label.set_text(_("Brightness"));
        group.add(brightness_label);
        let brightness_scale = Gtk.Scale.new_with_range(Gtk.Orientation.HORIZONTAL, 0, 100, 5);
        brightness_scale.set_valign(Gtk.Align.START);
        brightness_scale.set_digits(3);
        group.add(brightness_scale);

        let zone_group = {
            group, dropdowneffects, pick_color_button1, pick_color_button2, brightness_scale,
            device, zone,
        };

        // Populate from the last-fetched state before wiring signals, so
        // restoring the current state doesn't itself trigger a write-back.
        let zone_state = device._lighting_zones[zone.interfaceSuffix];
        let effect_index = this.findIndexOfEffect(zone_state.effect);
        dropdowneffects.set_selected(effect_index);
        this.updateColorPickerVisibility(zone_group, effect_index);
        brightness_scale.set_value(zone_state.brightness);
        pick_color_button1.set_rgba(new Gdk.RGBA({
            red: zone_state.color1[0] / 255,
            green: zone_state.color1[1] / 255,
            blue: zone_state.color1[2] / 255,
            alpha: 1.0 }));
        pick_color_button2.set_rgba(new Gdk.RGBA({
            red: zone_state.color2[0] / 255,
            green: zone_state.color2[1] / 255,
            blue: zone_state.color2[2] / 255,
            alpha: 1.0 }));

        dropdowneffects.connect("notify::selected-item", () => {
            this.changeLightingEffect(zone_group);
        });
        pick_color_button1.connect("notify::rgba", () => {
            this.changeLightingEffect(zone_group);
        });
        pick_color_button2.connect("notify::rgba", () => {
            this.changeLightingEffect(zone_group);
        });
        brightness_scale.connect("value-changed", () => {
            this._razer_dbus.SetZoneBrightness(
                device._device_serial,
                zone,
                this.onZoneBrightnessWritten,
                this.onZoneBrightnessWrittenError,
                brightness_scale.get_value()
            );
        });

        return zone_group;
    }

    findIndexOfEffect(effect) {
        if (effect === "none") return 0;
        if (effect === "static") return 1;
        if (effect === "breathSingle") return 2;
        if (effect === "breathDual") return 3;
        if (effect === "breathRandom") return 4;
        if (effect === "spectrum") return 5;
        if (effect === "reactive") return 6;
        return 0;
    }
    updateColorPickerVisibility(zone_group, effect_index) {
        let { pick_color_button1, pick_color_button2 } = zone_group;
        if (effect_index === 0) {//None
            pick_color_button1.hide();
            pick_color_button2.hide();
        }
        else if (effect_index === 1) {//static
            pick_color_button1.show();
            pick_color_button2.hide();
        }
        else if (effect_index === 2) {//breathe single
            pick_color_button1.show();
            pick_color_button2.hide();
        }
        else if (effect_index === 3) {//breathe dual
            pick_color_button1.show();
            pick_color_button2.show();
        }
        else if (effect_index === 4) {//breathe random
            pick_color_button1.hide();
            pick_color_button2.hide();
        }
        else if (effect_index === 5) {//spectrum
            pick_color_button1.hide();
            pick_color_button2.hide();
        }
        else if (effect_index === 6) {//reactive
            pick_color_button1.show();
            pick_color_button2.hide();
        }
    }
    changeLightingEffect(zone_group) {
        let { device, zone, dropdowneffects, pick_color_button1, pick_color_button2 } = zone_group;
        let effect_index = dropdowneffects.get_selected();
        this.updateColorPickerVisibility(zone_group, effect_index);
        //console.error(`changeLightingEffect ${device._device_serial} ${zone.interfaceSuffix} ${effect_index}`);
        if (effect_index === 0) {//None
            this._razer_dbus.SetZoneNone(
                device._device_serial,
                zone,
                this.onZoneNone.bind(this),
                this.onZoneNoneError.bind(this)
            );
        }
        else if (effect_index === 1) {//static
            let color1_rgba = pick_color_button1.get_rgba();

            this._razer_dbus.SetZoneStatic(
                device._device_serial,
                zone,
                this.onZoneStatic.bind(this),
                this.onZoneStaticError.bind(this),
                color1_rgba.red * 255, color1_rgba.green * 255, color1_rgba.blue * 255,
            );
        }
        else if (effect_index === 2) {//breathe single
            let color1_rgba = pick_color_button1.get_rgba();

            this._razer_dbus.SetZoneBreathSingle(
                device._device_serial,
                zone,
                this.onZoneBreathSingle.bind(this),
                this.onZoneBreathSingleError.bind(this),
                color1_rgba.red * 255, color1_rgba.green * 255, color1_rgba.blue * 255,
            );
        }
        else if (effect_index === 3) {//breathe dual
            let color1_rgba = pick_color_button1.get_rgba();
            let color2_rgba = pick_color_button2.get_rgba();

            this._razer_dbus.SetZoneBreathDual(
                device._device_serial,
                zone,
                this.onZoneBreathDual.bind(this),
                this.onZoneBreathDualError.bind(this),
                color1_rgba.red * 255, color1_rgba.green * 255, color1_rgba.blue * 255,
                color2_rgba.red * 255, color2_rgba.green * 255 , color2_rgba.blue * 255
            );
        }
        else if (effect_index === 4) {//breathe random
            this._razer_dbus.SetZoneBreathRandom(
                device._device_serial,
                zone,
                this.onZoneBreathRandom.bind(this),
                this.onZoneBreathRandomError.bind(this)
            );
        }
        else if (effect_index === 5) {//spectrum
            this._razer_dbus.SetZoneSpectrum(
                device._device_serial,
                zone,
                this.onZoneSpectrum.bind(this),
                this.onZoneSpectrumError.bind(this)
            );
        }
        else if (effect_index === 6) {//reactive
            let color1_rgba = pick_color_button1.get_rgba();

            this._razer_dbus.SetZoneReactive(
                device._device_serial,
                zone,
                this.onZoneReactive.bind(this),
                this.onZoneReactiveError.bind(this),
                color1_rgba.red * 255, color1_rgba.green * 255, color1_rgba.blue * 255, 255
            );
        }
    }
    getSelectedDeviceName() {
        let selected_item = this._dropdowndevices.get_selected_item();
        if (selected_item === null)
            return null;
        return selected_item.get_string();
    }
    getSelectedDevice() {
        let selected_device_name = this.getSelectedDeviceName();
        if (selected_device_name === null) return null;
        return this._razerpuppyPrefs.getDetectedDeviceByName(selected_device_name);
    }
    onZoneBreathDual(_device_serial) {
    }
    onZoneBreathDualError(device_serial, error) {
        console.error(`onZoneBreathDualError ${device_serial} ${error}`);
    }
    onZoneBreathRandom(_device_serial) {
    }
    onZoneBreathRandomError(device_serial, error) {
        console.error(`onZoneBreathRandomError ${device_serial} ${error}`);
    }
    onZoneBreathSingle(_device_serial) {
    }
    onZoneBreathSingleError(device_serial, error) {
        console.error(`onZoneBreathSingleError ${device_serial} ${error}`);
    }
    onZoneBrightnessWritten(_device_serial) {
    }
    onZoneBrightnessWrittenError(device_serial, error) {
        console.error(`onZoneBrightnessWrittenError ${device_serial} ${error}`);
    }
    onZoneNone(_device_serial) {
    }
    onZoneNoneError(device_serial, error) {
        console.error(`onZoneNoneError ${device_serial} ${error}`);
    }
    onZoneReactive(_device_serial) {
    }
    onZoneReactiveError(device_serial, error) {
        console.error(`onZoneReactiveError ${device_serial} ${error}`);
    }
    onZoneSpectrum(_device_serial) {
    }
    onZoneSpectrumError(device_serial, error) {
        console.error(`onZoneSpectrumError ${device_serial} ${error}`);
    }
    onZoneStatic(_device_serial) {
    }
    onZoneStaticError(device_serial, error) {
        console.error(`onZoneStaticError ${device_serial} ${error}`);
    }
    onDeviceName(device) {
        let has_any_zone = Constants.SUPPORTED_LIGHTING_ZONES.some(
            (zone) => device._lighting_zones[zone.interfaceSuffix]?.hasEffect);
        this._razerpuppyPrefs.logDevelopment(`RGB Page Device ${device._device_serial} has RGB lighting: ${has_any_zone}`);
        if (!has_any_zone) return;
        if (this._added_device_serials.has(device._device_serial)) return;
        this._added_device_serials.add(device._device_serial);

        this._combo_strings.append(device._device_name);
    }
    onDeviceType(_device) {

    }
}
