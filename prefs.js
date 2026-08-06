import Gio from "gi://Gio";

import { ExtensionPreferences, gettext as _, } from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js";
import * as Constants from './constants.js'
import * as DpiPageHandler from "./prefsdpipage.js";
import * as PowerPagehandler from "./prefspowerpage.js"
import * as AboutPagehandler from "./prefsaboutspage.js"
import * as RgbPagehandler from "./prefsrgbpage.js"
import * as RazerDbusHandler from './razerdbushandler.js'

//glib-compile-schemas schemas/

export default class RazerPuppyPreferences extends ExtensionPreferences {
  constructor(metadata) {
    super(metadata);
    console.info(`constructing ${this.metadata.name}`);    
    this._devices = [];            
  }
  fillPreferencesWindow(window) {
    this._window = window;
    this._razer_dbus = new RazerDbusHandler.RazerDbusHandler();
    this._razer_dbus.GetDevices(this.onDeviceList.bind(this), this.onDeviceListError.bind(this));
    //Dpi Settings
    this._dpiPageHandler = new DpiPageHandler.DpiPageHandler(this);
    this._dpiPageHandler.createPage();

    this._powerPageHandler = new PowerPagehandler.PowerPageHandler(this);
    this._powerPageHandler.createPage();

    this._rgbPageHandler = new RgbPagehandler.RgbPageHandler(this);
    this._rgbPageHandler.createPage();

    this._aboutPageHandler = new AboutPagehandler.AboutPageHandler(this);
    this._aboutPageHandler.createPage();

    /*window.connect("close-request", () => {      
    });*/
  }
  getDeviceBySerial(device_serial) {
    try {
      for (let i = 0; i < this._devices.length; ++i) {
        if (this._devices[i]._device_serial === device_serial)
          return this._devices[i];
      }
    }
    catch (error) {
      this.logException(`prefs getDeviceBySerial exception [${error}]`);
    }
    this.logDevelopment(`prefs getDeviceBySerial ${device_serial} NOT FOUND out of ${this._devices.length} `);
    return null;
  }
  getDetectedDeviceByName(device_name) {
    try {
      for (let i = 0; i < this._devices.length; ++i) {
        if (this._devices[i]._device_name === device_name)
          return this._devices[i];
      }
    }
    catch (error) {
      this.logException(`prefs getDetectedDeviceByName ${device_name} [${error}]`);
    }
    this.logDevelopment(`prefs getDetectedDeviceByName ${device_name} NOT FOUND out of ${this._devices.length} `);
    return null;
  }
  // Introspects one lighting zone's interface (and its, possibly separate,
  // brightness interface) and reports which effects/brightness it supports.
  probeZoneCapabilities(bus_info, zone) {
    let capabilities = {
      hasEffect: false,
      hasStatic: false,
      hasWave: false,
      hasSpectrum: false,
      hasNone: false,
      hasBreathSingle: false,
      hasBreathDual: false,
      hasBreathRandom: false,
      hasReactive: false,
      hasBrightness: false,
      // Placeholder state until fetchZoneState() resolves for real, so
      // consumers never see a half-initialized zone.
      effect: "none",
      brightness: 0,
      color1: [0, 0, 0],
      color2: [0, 0, 0],
      color3: [0, 0, 0],
    };
    if (bus_info === null) return capabilities;
    let bus_zone_interface = bus_info.lookup_interface('razer.device.lighting.' + zone.interfaceSuffix);
    if (bus_zone_interface !== null) {
      capabilities.hasEffect = bus_zone_interface.lookup_method(`get${zone.methodPrefix}Effect`) !== null;
      capabilities.hasStatic = bus_zone_interface.lookup_method(`set${zone.methodPrefix}Static`) !== null;
      capabilities.hasWave = bus_zone_interface.lookup_method(`set${zone.methodPrefix}Wave`) !== null;
      capabilities.hasSpectrum = bus_zone_interface.lookup_method(`set${zone.methodPrefix}Spectrum`) !== null;
      capabilities.hasNone = bus_zone_interface.lookup_method(`set${zone.methodPrefix}None`) !== null;
      capabilities.hasBreathSingle = bus_zone_interface.lookup_method(`set${zone.methodPrefix}BreathSingle`) !== null;
      capabilities.hasBreathDual = bus_zone_interface.lookup_method(`set${zone.methodPrefix}BreathDual`) !== null;
      capabilities.hasBreathRandom = bus_zone_interface.lookup_method(`set${zone.methodPrefix}BreathRandom`) !== null;
      capabilities.hasReactive = bus_zone_interface.lookup_method(`set${zone.methodPrefix}Reactive`) !== null;
    }
    let bus_brightness_interface = bus_info.lookup_interface(zone.brightnessInterface);
    if (bus_brightness_interface !== null) {
      capabilities.hasBrightness = bus_brightness_interface.lookup_method(zone.brightnessSet) !== null;
    }
    return capabilities;
  }
  onIntrospect(device_serial, xml) {
    let device = this.getDeviceBySerial(device_serial);
    device._has_get_battery_method = false;
    for (const zone of Constants.SUPPORTED_LIGHTING_ZONES) {
      device._lighting_zones[zone.interfaceSuffix] = this.probeZoneCapabilities(null, zone);
    }
    let bus_info = Gio.DBusNodeInfo.new_for_xml(xml);
    if (bus_info !== null) {
      //Battery Interface
      let bus_power_interface = bus_info.lookup_interface('razer.device.power');
      if (bus_power_interface !== null) {
        let get_battery_method = bus_power_interface.lookup_method('getBattery');
        if (get_battery_method !== null) {
          this.logDevelopment(`prefs onIntrospect ${device_serial} found getBattery method!`);
          device._has_get_battery_method = true;
        }
      }

      //RGB lighting zones
      for (const zone of Constants.SUPPORTED_LIGHTING_ZONES) {
        device._lighting_zones[zone.interfaceSuffix] = this.probeZoneCapabilities(bus_info, zone);
        if (device._lighting_zones[zone.interfaceSuffix].hasEffect) {
          this.logDevelopment(`prefs onIntrospect ${device_serial} found ${zone.interfaceSuffix} rgb interface!`);
        }
      }
    }
    else
      this.logDevelopment(`prefs onIntrospect ${device_serial} found NO lighting interfaces!`);

    this._razer_dbus.GetDeviceName(device._device_serial,
      this.onDeviceName.bind(this),
      this.onDeviceNameError.bind(this));
  }
  // Fetches one zone's current effect/brightness/colors, storing the
  // result into device._lighting_zones[zone.interfaceSuffix]. Zones fetch
  // concurrently, so device._pending_zone_fetches tracks how many are
  // still in flight — the device isn't handed to the RGB page until all
  // of them have settled (succeeded or failed), so it's never shown with
  // some zones still at placeholder state.
  fetchZoneState(device_serial, zone) {
    this._razer_dbus.GetZoneEffect(device_serial, zone,
      (serial, effect) => this.onZoneEffect(serial, zone, effect),
      (serial, error) => this.onZoneEffectError(serial, zone, error));
  }
  zoneFetchSettled(device_serial) {
    let device = this.getDeviceBySerial(device_serial);
    if (device === null) return;
    device._pending_zone_fetches = Math.max(0, device._pending_zone_fetches - 1);
    if (device._pending_zone_fetches === 0) {
      this._rgbPageHandler.onDeviceName(device);
    }
  }
  onZoneEffect(device_serial, zone, effect) {
    this.logDevelopment(`prefs onZoneEffect [${device_serial}] [${zone.interfaceSuffix}] [${effect}]`);

    try {
      let device = this.getDeviceBySerial(device_serial);
      device._lighting_zones[zone.interfaceSuffix].effect = effect;
      this._razer_dbus.GetZoneBrightness(device_serial, zone,
        (serial, brightness) => this.onZoneBrightness(serial, zone, brightness),
        (serial, error) => this.onZoneBrightnessError(serial, zone, error));

    }
    catch (error) {
      this.logException(`prefs onZoneEffect EXCEPTION [${device_serial}] [${zone.interfaceSuffix}] [${error}]`);
      this.zoneFetchSettled(device_serial);
    }

  }
  onZoneEffectError(device_serial, zone, error) {
    this.logException(`prefs onZoneEffectError [${device_serial}] [${zone.interfaceSuffix}] [${error}]`);
    this.zoneFetchSettled(device_serial);
  }
  onZoneBrightness(device_serial, zone, brightness) {
    this.logDevelopment(`prefs onZoneBrightness [${device_serial}] [${zone.interfaceSuffix}] [${brightness}]`);

    try {
      let device = this.getDeviceBySerial(device_serial);
      device._lighting_zones[zone.interfaceSuffix].brightness = brightness;
      this._razer_dbus.GetZoneEffectColors(device_serial, zone,
        (serial, colors) => this.onZoneEffectColors(serial, zone, colors),
        (serial, error) => this.onZoneEffectColorsError(serial, zone, error));

    }
    catch (error) {
      this.logException(`prefs onZoneBrightness EXCEPTION [${device_serial}] [${zone.interfaceSuffix}] [${error}]`);
      this.zoneFetchSettled(device_serial);
    }
  }
  onZoneBrightnessError(device_serial, zone, error) {
    this.logException(`prefs onZoneBrightnessError [${device_serial}] [${zone.interfaceSuffix}] [${error}]`);
    this.zoneFetchSettled(device_serial);
  }
  onZoneEffectColors(device_serial, zone, colors_array) {
    this.logDevelopment(`prefs onZoneEffectColors [${device_serial}] [${zone.interfaceSuffix}] [${colors_array.length}]`);
    try {
      let device = this.getDeviceBySerial(device_serial);
      let zone_state = device._lighting_zones[zone.interfaceSuffix];
      zone_state.color1 = [0, 0, 0];
      zone_state.color2 = [0, 0, 0];
      zone_state.color3 = [0, 0, 0];
      if (colors_array.length >= 3) {
        zone_state.color1[0] = colors_array[0];
        zone_state.color1[1] = colors_array[1];
        zone_state.color1[2] = colors_array[2];
      }
      if (colors_array.length >= 6) {
        zone_state.color2[0] = colors_array[3];
        zone_state.color2[1] = colors_array[4];
        zone_state.color2[2] = colors_array[5];
      }
      if (colors_array.length >= 9) {
        zone_state.color3[0] = colors_array[6];
        zone_state.color3[1] = colors_array[7];
        zone_state.color3[2] = colors_array[8];
      }
    }
    catch (error) {
      this.logException(`prefs onZoneEffectColors EXCEPTION [${device_serial}] [${zone.interfaceSuffix}] [${error}]`);
    }
    this.zoneFetchSettled(device_serial);
  }
  onZoneEffectColorsError(device_serial, zone, error) {
    this.logException(`prefs onZoneEffectColorsError [${device_serial}] [${zone.interfaceSuffix}] [${error}]`);
    this.zoneFetchSettled(device_serial);
  }
  onDeviceList(device_list) {
    this.logDevelopment(`prefs onDeviceList [${device_list}]`);
    try {
      for (let i = 0; i < device_list.length; ++i) {
        let device_serial = device_list[i];
        let device = this.getDeviceBySerial(device_serial);
        if (device === null) {
          device = new RazerDbusHandler.RazerDevice();
          device._device_serial = device_serial;
          this._devices.push(device);
        }
        this._razer_dbus.Introspect(device._device_serial, this.onIntrospect.bind(this));
      }

    }
    catch (e) {
      this.logException(`prefs onDeviceList exception [${device_list}] [${e}]`);
    }

  }
  onDeviceListError(error) {
    this.logException(`prefs onDeviceListError [${error}]`);
  }
  onDeviceName(device_serial, device_name) {
    this.logDevelopment(`prefs onDeviceName [${device_serial}] [${device_name}]`);
    try {

      let device = this.getDeviceBySerial(device_serial);
      if (device !== null) {
        device._device_name = device_name;        
        this._dpiPageHandler.onDeviceName(this._dpiPageHandler, device);        
        this._powerPageHandler.onDeviceName(this._powerPageHandler, device);        
        this._razer_dbus.GetDeviceType(device._device_serial,
          this.onDeviceType.bind(this),
          this.onDeviceTypeError.bind(this));
        let zones_to_fetch = Constants.SUPPORTED_LIGHTING_ZONES.filter(
          (zone) => device._lighting_zones[zone.interfaceSuffix].hasBrightness);
        device._pending_zone_fetches = zones_to_fetch.length;
        if (zones_to_fetch.length === 0) {
          this._rgbPageHandler.onDeviceName(device);
        }
        for (const zone of zones_to_fetch) {
          this.fetchZoneState(device._device_serial, zone);
        }
      }
    }
    catch (error) {
      this.logException(`prefs onDeviceName EXCEPTION [${device_serial}] [${device_name}] [${error}]`);
    }
  }
  onDeviceNameError(device_serial, error) {
    this.logException(`prefs onDeviceNameError [${device_serial}] [${error}]`);
  }
  onDeviceType(device_serial, device_type) {
    this.logDevelopment(`prefs onDeviceType [${device_serial}] [${device_type}]`);
    try {
      let device = this.getDeviceBySerial(device_serial);
      if (device !== null)
        device._device_type = device_type;

      this._dpiPageHandler.onDeviceType(this._dpiPageHandler, device);
      this._powerPageHandler.onDeviceType(this._powerPageHandler, device);
      if (device_type === Constants.DEVICE_TYPE_MOUSE) {
        this._razer_dbus.GetDpi(device_serial, this.onGetDpi.bind(this), this.onGetDpiError.bind(this));
        this._razer_dbus.GetDpiStages(device_serial, this.onGetDpiStages.bind(this), this.onGetDpiStagesError.bind(this));
      }

    }
    catch (error) {
      this.logException(`prefs onDeviceType EXCEPTION [${device_serial}] [${error}]`);
    }
  }
  onDeviceTypeError(device_serial, error) {
    this.logException(`prefs onDeviceTypeError [${device_serial}] [${error}]`);
  }
  onGetDpiStages(device_serial, stages) {
    this.logDevelopment(`prefs onGetDpiStages [${device_serial}] [${stages.length}] [${stages}]`);
    if (stages === null)
      return;
    try {
      let device = this.getDeviceBySerial(device_serial);
      if (device === null) return;
      device._onboard_dpis = [];
      device._onboard_dpis_xy = [];
      //let active_stage = stages[0];
      for (let index = 0; index < stages[1].length; ++index) {
        let stage = stages[1][index];
        let x = stage[0];
        let y = stage[1];
        device._onboard_dpis_xy.push([x, y]);
        device._onboard_dpis.push(x);
      }
      this._dpiPageHandler.onGetDpiStages(device);
      this._razer_dbus.GetMaxDpi(device_serial, this.onGetMaxDpi.bind(this), this.onGetMaxDpi.bind(this));
    }
    catch (error) {
      this.logException(`prefs onGetDpiStages exception [${device_serial}] [${error}]`);
    }
  }
  onGetDpiStagesError(device_serial, error) {
    this.logException(`prefs onGetDpiStagesError [${device_serial}] [${error}]`);
  }
  onGetDpi(device_serial, dpi) {
    this.logDevelopment(`prefs onGetDpi [${device_serial}] [${dpi}]`);

    try {
      let device = this.getDeviceBySerial(device_serial);
      if (device === null) return;
      device._current_dpi = dpi[0];
      device._current_dpi_xy = dpi;
    }
    catch (error) {
      this.logException(`prefs onGetDpi exception [${device_serial}] [${error}]`);
    }

  }
  onGetDpiError(device_serial, error) {
    this.logException(`prefs onGetDpiError [${device_serial}] [${error}]`);
  }
  onGetMaxDpi(device_serial, maxdpi) {
    this.logDevelopment(`prefs onGetMaxDpi [${device_serial}] [${maxdpi}]`);

    try {
      let device = this.getDeviceBySerial(device_serial);
      if (device === null) return;
      device._max_dpi = maxdpi;
      this._dpiPageHandler.onGetMaxDpi(this._dpiPageHandler, device);
    }
    catch (error) {
      this.logException(`prefs onGetMaxDpi exception [${device_serial}] [${error}]`);
    }

  }
  onGetMaxDpiError(device_serial, error) {
    this.logException(`prefs onGetMaxDpiError [${device_serial}] [${error}]`);
  }
  onRefreshDpiStages(device_serial, stages) {
    this.logDevelopment(`prefs onRefreshDpiStages [${device_serial}] [${stages.length}] [${stages}]`);
    if (stages === null) return;
    try {
      let device = this.getDeviceBySerial(device_serial);
      if (device === null) return;
      device._onboard_dpis = [];
      device._onboard_dpis_xy = [];
      //let active_stage = stages[0];
      for (let index = 0; index < stages[1].length; ++index) {
        let stage = stages[1][index];
        let x = stage[0];
        let y = stage[1];
        device._onboard_dpis_xy.push([x, y]);
        device._onboard_dpis.push(x);
      }
      this._dpiPageHandler.onRefreshDpiStages(this._dpiPageHandler, device);      
    }
    catch (error) {
      this.logException(`prefs onRefreshDpiStages exception [${device_serial}] [${error}]`);
    }
    
  }
  logDevelopment(message) {
    if (Constants.LOG_DEVELOPMENT_ENABLED) 
      console.error(message);  
  }
  logException(message) {
    console.error(message);  
  }
}
