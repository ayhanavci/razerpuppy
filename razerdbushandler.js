import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import * as Constants from './constants.js'

function logException(message) {
    console.error(message);
}

export class RazerDbusHandler {
    constructor() {

    }
    async GetDeviceInterface(method) {
        let log_method_name = "GetDeviceInterface";
        try {
            await Gio.DBusProxy.new_for_bus(
                Gio.BusType.SESSION,
                Gio.DBusProxyFlags.NONE,
                null,
                'org.razer',
                '/org/razer',
                'razer.devices',
                null,
                method);
        } catch (e) {
            logException(`${log_method_name} new_for_bus error: ${e}`);
        }
    }
    async GetDevicePowerInterface(device_serial, method) {
        let log_method_name = "GetDevicePowerInterface";
        try {
            await Gio.DBusProxy.new_for_bus(
                Gio.BusType.SESSION,
                Gio.DBusProxyFlags.NONE,
                null,
                'org.razer',
                '/org/razer/device/' + device_serial,
                'razer.device.power',
                null,
                method);
        } catch (e) {
            logException(`${log_method_name} new_for_bus error: ${e}`);
        }
    }
    async GetDeviceMiscInterface(device_serial, method) {
        let log_method_name = "GetDeviceMiscInterface";
        try {
            await Gio.DBusProxy.new_for_bus(
                Gio.BusType.SESSION,
                Gio.DBusProxyFlags.NONE,
                null,
                'org.razer',
                '/org/razer/device/' + device_serial,
                'razer.device.misc',
                null,
                method);
        } catch (e) {
            logException(`${log_method_name} new_for_bus error: ${e}`);
        }
    }

    async GetDeviceDpiInterface(device_serial, method) {
        let log_method_name = "GetDeviceMiscInterface";
        try {
            await Gio.DBusProxy.new_for_bus(
                Gio.BusType.SESSION,
                Gio.DBusProxyFlags.NONE,
                null,
                'org.razer',
                '/org/razer/device/' + device_serial,
                'razer.device.dpi',
                null,
                method);
        } catch (e) {
            logException(`${log_method_name} new_for_bus error: ${e}`);
        }
    }
    async GetDeviceLightingInterface(device_serial, interface_name, method) {
        let log_method_name = "GetDeviceLightingInterface";
        try {
            await Gio.DBusProxy.new_for_bus(
                Gio.BusType.SESSION,
                Gio.DBusProxyFlags.NONE,
                null,
                'org.razer',
                '/org/razer/device/' + device_serial,
                interface_name,
                null,
                method);
        } catch (e) {
            logException(`${log_method_name} new_for_bus error: ${e}`);
        }
    }

    async GetDevices(devicelist_callback, devicelist_error_callback) {
        let log_method_name = "GetDevices";
        await this.GetDeviceInterface((connection, _res, _data) => {
            try {
                //logDevelopment("GetDevices connection:" + connection + " RES:" + res + "  DATA:" + data);
                const reply = connection.call_sync('getDevices', null,
                    Gio.DBusCallFlags.NONE, -1, null);
                const value = reply.get_child_value(0);
                devicelist_callback(value.get_strv(), null);
            }
            catch (e) {
                logException(`${log_method_name} call_sync error: ${e}`);
                devicelist_error_callback(e);
            }
        });
    }    
    //MISC INTERFACE START
    async GetDeviceName(device_serial, device_name_callback, device_name_error_callback) {
        let log_method_name = "GetDeviceName";
        await this.GetDeviceMiscInterface(device_serial, (connection, _res, _data) => {
            try {
                connection.call('getDeviceName', null,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, res, __data) => {
                        try {
                            const reply = connection.call_finish(res);
                            const [device_name] = reply.recursiveUnpack();
                            device_name_callback(device_serial, device_name);
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION:${e}`);
                            device_name_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} getDeviceName error ${e}`);
                device_name_error_callback(device_serial, e);
            }

        });
    }
    async GetDeviceType(device_serial, device_type_callback, device_type_error_callback) {
        let log_method_name = "GetDeviceType";
        await this.GetDeviceMiscInterface(device_serial, (connection, _res, _data) => {
            try {
                connection.call('getDeviceType', null,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, res, __data) => {
                        try {
                            const reply = connection.call_finish(res);
                            const [device_type] = reply.recursiveUnpack();
                            device_type_callback(device_serial, device_type);
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION:${e}`);
                            device_type_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} getDeviceName error ${e}`);
                device_type_error_callback(device_serial, e);
            }

        });
    }
    async GetPollRate(device_serial, device_getpollrate_callback, device_getpollrate_error_callback) {
        let log_method_name = "GetPollRate";
        await this.GetDeviceMiscInterface(device_serial, (connection, _res, _data) => {
            try {
                connection.call('getPollRate', null,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, res, __data) => {
                        try {
                            const reply = connection.call_finish(res);
                            const [poll_rate] = reply.recursiveUnpack();
                            device_getpollrate_callback(device_serial, poll_rate);
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION:${e}`);
                            device_getpollrate_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} call error ${e}`);
                device_getpollrate_error_callback(device_serial, e);
            }
        });
    }
    async SetPollRate(device_serial, poll_rate) {
        let log_method_name = "SetPollRate";
        await this.GetDeviceMiscInterface(device_serial, (connection, _res, _data) => {
            try {
                const parameters = new GLib.Variant('(q)', [
                    poll_rate,                           
                ]);
                connection.call('setPollRate', parameters,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, __res, __data) => {});
            }
            catch (e) {
                logException(`${log_method_name} call error ${e}`);
            }

        });
    }
    //MISC INTERFACE END
    //POWER INTERFACE START
    async GetBatteryPower(device_serial, power_callback, power_error_callback) {
        let log_method_name = "GetBatteryPower";
        await this.GetDevicePowerInterface(device_serial, (connection, _res, _data) => {
            try {
                connection.call('getBattery', null,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, res, __data) => {
                        try {
                            const reply = connection.call_finish(res);
                            const [power_level] = reply.recursiveUnpack();
                            try {
                                power_callback(device_serial, power_level, false);
                            }
                            catch (ex) {
                                power_error_callback(device_serial, ex);
                            }

                        }
                        catch (e) {
                            //let type = console.log(Object.prototype.toString.call(e));
                            let errorCode = Gio.DBusError.get_remote_error(e);
                            logException(`${log_method_name} connection.call [${e.message}] ${errorCode} EXCEPTION: ${e}`);
                            if (errorCode === "org.freedesktop.DBus.Error.UnknownMethod")
                                power_callback(device_serial, -1, true);
                            else
                                power_error_callback(device_serial, e);
                        }

                    });

            }
            catch (e) {
                logException(`${log_method_name} getBattery error: ${e}`);
                power_error_callback(device_serial, e);
            }

        });
    }
    async GetIsCharging(device_serial, is_charging_callback, is_charging_error_callback) {
        let log_method_name = "GetIsCharging";
        try {
            await this.GetDevicePowerInterface(device_serial, (connection, _res, _data) => {
                try {
                    connection.call('isCharging', null,
                        Gio.DBusCallFlags.NONE, -1, null,
                        (_source_object, res, __data) => {
                            try {
                                const reply = connection.call_finish(res);
                                const [is_charging] = reply.recursiveUnpack();
                                is_charging_callback(device_serial, is_charging, null);
                            }
                            catch (e) {
                                is_charging_error_callback(device_serial, e);                         
                            }
    
                        });
                }
                catch (e) {
                    logException(`${log_method_name} isCharging EXCEPTION: ${e}`);
                    is_charging_error_callback(device_serial, e, false);
                }
    
            });
        }
        catch (e) {
            is_charging_error_callback(device_serial, e, false);
        }        
    }
    async GetLowBatteryThreshold(device_serial, device_getlowbatterytreshold_callback, device_getlowbatterytreshold_error_callback) {
        let log_method_name = "GetLowBatteryThreshold";
        await this.GetDevicePowerInterface(device_serial, (connection, _res, _data) => {
            try {
                connection.call('getLowBatteryThreshold', null,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, res, __data) => {
                        try {
                            const reply = connection.call_finish(res);
                            const [treshold] = reply.recursiveUnpack();
                            device_getlowbatterytreshold_callback(device_serial, treshold);
                            //logDevelopment(`PARAM1:${size} PARAM2:${stages}`);                                    
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION:${e}`);
                            device_getlowbatterytreshold_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} call error ${e}`);
                device_getlowbatterytreshold_error_callback(device_serial, e);
            }

        });
    }
    async SetLowBatteryThreshold(device_serial, treshold) {
        let log_method_name = "SetLowBatteryThreshold";
        await this.GetDevicePowerInterface(device_serial, (connection, _res, _data) => {
            //logDevelopment(`${log_method_name} connection:${connection} RES:${res} DATA:${data}`);
            try {
                const parameters = new GLib.Variant('(y)', [
                    treshold,                           
                ]);
                connection.call('setLowBatteryThreshold', parameters,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, __res, __data) => {});
            }
            catch (e) {
                logException(`${log_method_name} call error ${e}`);
            }
        });
    }
    async GetIdleTime(device_serial, device_getidletime_callback, device_getidletime_error_callback) {
        let log_method_name = "GetIdleTime";
        await this.GetDevicePowerInterface(device_serial, (connection, _res, _data) => {
            //logDevelopment(`${log_method_name} connection:${connection} RES:${res} DATA:${data}`);
            try {
                connection.call('getIdleTime', null,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, res, __data) => {
                        try {
                            const reply = connection.call_finish(res);
                            const [treshold] = reply.recursiveUnpack();
                            device_getidletime_callback(device_serial, treshold);
                            //logDevelopment(`PARAM1:${size} PARAM2:${stages}`);                                    
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION:${e}`);
                            device_getidletime_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} call error ${e}`);
                device_getidletime_error_callback(device_serial, e);
            }

        });

    }
    async SetIdleTime(device_serial, idle_time) {
        let log_method_name = "SetIdleTime";
        await this.GetDevicePowerInterface(device_serial, (connection, _res, _data) => {
            //logDevelopment(`${log_method_name} connection:${connection} RES:${res} DATA:${data}`);
            try {
                const parameters = new GLib.Variant('(q)', [
                    idle_time,                           
                ]);
                connection.call('setIdleTime', parameters,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, __res, __data) => {
                        //const reply = connection.call_finish(res);
                        //logDevelopment(`${log_method_name} ${res.get_completed()} ${reply}`);

                    });
                return true;
            }
            catch (e) {
                logException(`${log_method_name} call error ${e}`);
                return false;
            }

        });
    }    
    //POWER INTERFACE END
    //DPI INTERFACE START
    async GetDpiStages(device_serial, device_getdpi_stages_callback, device_getdpi_stages_error_callback) {
        let log_method_name = "GetDpiStages";
        await this.GetDeviceDpiInterface(device_serial, (connection, _res, _data) => {
            try {
                connection.call('getDPIStages', null,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, res, __data) => {
                        try {
                            const reply = connection.call_finish(res);
                            const [stages] = reply.recursiveUnpack();
                            device_getdpi_stages_callback(device_serial, stages);
                            //logDevelopment(`PARAM1:${stages} PARAM2:${reply}`);  //((ya(qq)))                                  
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION:${e}`);
                            device_getdpi_stages_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} GetDpiStages error ${e}`);
                device_getdpi_stages_error_callback(device_serial, e);
            }

        });

    }
    async GetDpi(device_serial, device_getdpi_callback, device_getdpi_error_callback) {
        let log_method_name = "GetDpi";
        await this.GetDeviceDpiInterface(device_serial, (connection, _res, _data) => {                    
            try {
                connection.call('getDPI', null,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, res, __data) => {
                        try {
                            const reply = connection.call_finish(res);
                            const [stages] = reply.recursiveUnpack();
                            device_getdpi_callback(device_serial, stages);
                            //logDevelopment(`PARAM1:${size} PARAM2:${stages}`);                                    
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION:${e}`);
                            device_getdpi_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} call error ${e}`);
                device_getdpi_error_callback(device_serial, e);
            }

        });

    }
    /*(0x05, [(1200, 1200), (2200, 2200), (3300, 3300), (4300, 4300), (6400, 6400)]) */
    async SetDpi(device_serial, dpi) {
        let log_method_name = "SetDpi";
        await this.GetDeviceDpiInterface(device_serial, (connection, _res, _data) => {
            //logDevelopment(`${log_method_name} connection:${connection} RES:${res} DATA:${data}`);
            try {
                const parameters = new GLib.Variant('(ii)', [
                    dpi,
                    dpi,
                ]);
                connection.call('setDPI', parameters,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, __res, __data) => {
                        //const reply = connection.call_finish(res);
                        //logDevelopment(`${log_method_name} ${res.get_completed()} ${reply}`);

                    });
            }
            catch (e) {
                logException(`${log_method_name} call error ${e}`);
            }

        })
    }
    async SetDpiStages(device_serial, active_stage, dpi_stages) {
        let log_method_name = "SetDpiStages";
        await this.GetDeviceDpiInterface(device_serial, (connection, _res, _data) => {
            //logDevelopment(`${log_method_name} connection:${connection} RES:${res} DATA:${data}`);
            try {
                const parameters = new GLib.Variant('(yaaq)', [                        
                    active_stage,
                    dpi_stages, 
                ]);
                connection.call('setDPIStages', parameters,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, __res, __data) => {
                        //const reply = connection.call_finish(res);
                        //logDevelopment(`${log_method_name} ${res.get_completed()} ${reply}`);

                    });
            }
            catch (e) {
                logException(`${log_method_name} call error ${e}`);
            }

        });
    }
    async GetMaxDpi(device_serial, device_getmaxdpi_callback, device_getmaxdpi_error_callback) {
        let log_method_name = "GetMaxDpi";
        await this.GetDeviceDpiInterface(device_serial, (connection, _res, _data) => {
            try {
                connection.call('maxDPI', null,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, res, __data) => {
                        try {
                            const reply = connection.call_finish(res);
                            const [maxdpi] = reply.recursiveUnpack();
                            device_getmaxdpi_callback(device_serial, maxdpi);
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION:${e}`);
                            device_getmaxdpi_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} call error ${e}`);
                device_getmaxdpi_error_callback(device_serial, e);
            }

        });
    }
    //DPI INTERFACE END    
    async Introspect(device_serial, introspect_callback) {
        let log_method_name = "Introspect";
        try {            
            await Gio.DBusProxy.new_for_bus(
                Gio.BusType.SESSION,
                Gio.DBusProxyFlags.NONE,
                null,
                'org.razer',
                '/org/razer/device/' + device_serial,
                'org.freedesktop.DBus.Introspectable',
                null,
                (connection, _res, _data) => {
                    try {
                        //logDevelopment(`${log_method_name} CALLING ${device_serial}`);           
                        connection.call('Introspect', null,
                            Gio.DBusCallFlags.NONE, -1, null,
                            (_source_object, res, __data) => {
                                const reply = connection.call_finish(res);
                                const [xml_data] = reply.recursiveUnpack();
                                //logDevelopment(`${log_method_name} CALL SUCCESS ${device_serial}`);    
                                introspect_callback(device_serial, xml_data);
                            });
                    }
                    catch (e) {
                        logException(`${log_method_name} call error ${e}`);
                    }

                });
        } catch (e) {
            logException(`${log_method_name} new_for_bus error ${device_serial} ${e}`);
        }
    }
    //ZONE LIGHTING START
    // Generic per-zone lighting methods, driven by the zone descriptors in
    // Constants.LIGHTING_ZONES (LOGO, SCROLL, CHROMA, LEFT, RIGHT). Every
    // zone's effect methods live on 'razer.device.lighting.<interfaceSuffix>'
    // under a per-zone method prefix (e.g. Logo -> setLogoStatic, none for
    // Chroma -> setStatic); brightness may live on a different interface
    // entirely, so it's addressed via the descriptor's own interface/method
    // names instead of the prefix convention.
    async GetZoneEffect(device_serial, zone, get_effect_callback, get_effect_error_callback) {
        let log_method_name = `GetZoneEffect(${zone.interfaceSuffix})`;
        await this.GetDeviceLightingInterface(device_serial, 'razer.device.lighting.' + zone.interfaceSuffix, (connection, _res, _data) => {
            try {
                connection.call(`get${zone.methodPrefix}Effect`, null,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, res, __data) => {
                        try {
                            const reply = connection.call_finish(res);
                            const [effect] = reply.recursiveUnpack();
                            get_effect_callback(device_serial, effect);
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION: ${e}`);
                            get_effect_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} EXCEPTION: ${e}`);
                get_effect_error_callback(device_serial, e);
            }

        });
    }
    async GetZoneBrightness(device_serial, zone, get_brightness_callback, get_brightness_error_callback) {
        let log_method_name = `GetZoneBrightness(${zone.interfaceSuffix})`;
        await this.GetDeviceLightingInterface(device_serial, zone.brightnessInterface, (connection, _res, _data) => {
            try {
                connection.call(zone.brightnessGet, null,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, res, __data) => {
                        try {
                            const reply = connection.call_finish(res);
                            const [brightness] = reply.recursiveUnpack();
                            get_brightness_callback(device_serial, brightness);
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION: ${e}`);
                            get_brightness_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} EXCEPTION: ${e}`);
                get_brightness_error_callback(device_serial, e);
            }

        });
    }
    async GetZoneEffectColors(device_serial, zone, get_colors_callback, get_colors_error_callback) {
        let log_method_name = `GetZoneEffectColors(${zone.interfaceSuffix})`;
        await this.GetDeviceLightingInterface(device_serial, 'razer.device.lighting.' + zone.interfaceSuffix, (connection, _res, _data) => {
            try {
                connection.call(`get${zone.methodPrefix}EffectColors`, null,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, res, __data) => {
                        try {
                            const reply = connection.call_finish(res);
                            let [colors] = reply.recursiveUnpack();
                            get_colors_callback(device_serial, colors);
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION: ${e}`);
                            get_colors_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} EXCEPTION: ${e}`);
                get_colors_error_callback(device_serial, e);
            }
        });
    }
    async SetZoneBreathDual(device_serial, zone,
        set_breath_dual_callback,
        set_breath_dual_error_callback,
        red1, green1, blue1,
        red2, green2, blue2) {
        let log_method_name = `SetZoneBreathDual(${zone.interfaceSuffix})`;
        await this.GetDeviceLightingInterface(device_serial, 'razer.device.lighting.' + zone.interfaceSuffix, (connection, _res, _data) => {
            try {
                const parameters = new GLib.Variant('(yyyyyy)', [
                    red1, green1, blue1,
                    red2, green2, blue2,
                ]);

                connection.call(`set${zone.methodPrefix}BreathDual`, parameters,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, __res, __data) => {
                        try {

                            set_breath_dual_callback(device_serial);
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION: ${e}`);
                            set_breath_dual_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} EXCEPTION: ${e}`);
                set_breath_dual_error_callback(device_serial, e);
            }

        });
    }
    async SetZoneBreathRandom(device_serial, zone,
        set_breath_random_callback,
        set_breath_random_error_callback) {
        let log_method_name = `SetZoneBreathRandom(${zone.interfaceSuffix})`;
        await this.GetDeviceLightingInterface(device_serial, 'razer.device.lighting.' + zone.interfaceSuffix, (connection, _res, _data) => {
            try {
                connection.call(`set${zone.methodPrefix}BreathRandom`, null,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, __res, __data) => {
                        try {
                            set_breath_random_callback(device_serial);
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION: ${e}`);
                            set_breath_random_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} EXCEPTION: ${e}`);
                set_breath_random_error_callback(device_serial, e);
            }

        });
    }
    async SetZoneBreathSingle(device_serial, zone,
        set_breath_single_callback,
        set_breath_single_error_callback,
        red, green, blue) {
        let log_method_name = `SetZoneBreathSingle(${zone.interfaceSuffix})`;
        await this.GetDeviceLightingInterface(device_serial, 'razer.device.lighting.' + zone.interfaceSuffix, (connection, _res, _data) => {
            try {
                const parameters = new GLib.Variant('(yyy)', [
                    red, green, blue
                ]);

                connection.call(`set${zone.methodPrefix}BreathSingle`, parameters,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, __res, __data) => {
                        try {
                            set_breath_single_callback(device_serial);
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION: ${e}`);
                            set_breath_single_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} EXCEPTION: ${e}`);
                set_breath_single_error_callback(device_serial, e);
            }

        });
    }
    async SetZoneBrightness(device_serial, zone,
        set_brightness_callback,
        set_brightness_error_callback,
        brightness) {
        let log_method_name = `SetZoneBrightness(${zone.interfaceSuffix})`;
        await this.GetDeviceLightingInterface(device_serial, zone.brightnessInterface, (connection, _res, _data) => {
            try {
                const parameters = new GLib.Variant('(d)', [brightness]);

                connection.call(zone.brightnessSet, parameters,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, __res, __data) => {
                        try {
                            set_brightness_callback(device_serial);
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION: ${e}`);
                            set_brightness_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} EXCEPTION: ${e}`);
                set_brightness_error_callback(device_serial, e);
            }

        });
    }
    async SetZoneNone(device_serial, zone,
        set_none_callback,
        set_none_error_callback) {
        let log_method_name = `SetZoneNone(${zone.interfaceSuffix})`;
        await this.GetDeviceLightingInterface(device_serial, 'razer.device.lighting.' + zone.interfaceSuffix, (connection, _res, _data) => {
            try {
                connection.call(`set${zone.methodPrefix}None`, null,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, __res, __data) => {
                        try {
                            set_none_callback(device_serial);
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION: ${e}`);
                            set_none_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} EXCEPTION: ${e}`);
                set_none_error_callback(device_serial, e);
            }

        });
    }
    async SetZoneReactive(device_serial, zone,
        set_reactive_callback,
        set_reactive_error_callback,
        red, green, blue, speed) {
        let log_method_name = `SetZoneReactive(${zone.interfaceSuffix})`;
        await this.GetDeviceLightingInterface(device_serial, 'razer.device.lighting.' + zone.interfaceSuffix, (connection, _res, _data) => {
            try {
                const parameters = new GLib.Variant('(yyyy)', [
                    red, green, blue, speed
                ]);

                connection.call(`set${zone.methodPrefix}Reactive`, parameters,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, __res, __data) => {
                        try {
                            set_reactive_callback(device_serial);
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION: ${e}`);
                            set_reactive_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} EXCEPTION: ${e}`);
                set_reactive_error_callback(device_serial, e);
            }

        });

    }
    async SetZoneSpectrum(device_serial, zone,
        set_spectrum_callback,
        set_spectrum_error_callback) {
        let log_method_name = `SetZoneSpectrum(${zone.interfaceSuffix})`;
        await this.GetDeviceLightingInterface(device_serial, 'razer.device.lighting.' + zone.interfaceSuffix, (connection, _res, _data) => {
            try {
                connection.call(`set${zone.methodPrefix}Spectrum`, null,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, __res, __data) => {
                        try {
                            set_spectrum_callback(device_serial);
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION: ${e}`);
                            set_spectrum_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} EXCEPTION: ${e}`);
                set_spectrum_error_callback(device_serial, e);
            }

        });

    }
    async SetZoneStatic(device_serial, zone,
        set_static_callback,
        set_static_error_callback,
        red, green, blue) {
        let log_method_name = `SetZoneStatic(${zone.interfaceSuffix})`;
        await this.GetDeviceLightingInterface(device_serial, 'razer.device.lighting.' + zone.interfaceSuffix, (connection, _res, _data) => {
            try {
                const parameters = new GLib.Variant('(yyy)', [
                    red, green, blue
                ]);

                connection.call(`set${zone.methodPrefix}Static`, parameters,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, __res, __data) => {
                        try {
                            set_static_callback(device_serial);
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION: ${e}`);
                            set_static_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} EXCEPTION: ${e}`);
                set_static_error_callback(device_serial, e);
            }

        });
    }
    async SetZoneWave(device_serial, zone,
        set_wave_callback,
        set_wave_error_callback,
        direction) {
        let log_method_name = `SetZoneWave(${zone.interfaceSuffix})`;
        await this.GetDeviceLightingInterface(device_serial, 'razer.device.lighting.' + zone.interfaceSuffix, (connection, _res, _data) => {
            try {
                const parameters = new GLib.Variant('(i)', [direction]);

                connection.call(`set${zone.methodPrefix}Wave`, parameters,
                    Gio.DBusCallFlags.NONE, -1, null,
                    (_source_object, __res, __data) => {
                        try {
                            set_wave_callback(device_serial);
                        }
                        catch (e) {
                            logException(`${log_method_name} connection.call EXCEPTION: ${e}`);
                            set_wave_error_callback(device_serial, e);
                        }

                    });
            }
            catch (e) {
                logException(`${log_method_name} EXCEPTION: ${e}`);
                set_wave_error_callback(device_serial, e);
            }

        });
    }
    //ZONE LIGHTING END

    //LOGO LIGHT START
    // Thin wrappers preserving the existing Logo-specific API/behavior,
    // now implemented in terms of the generic zone methods above.
    async GetLogoEffect(device_serial, get_logo_callback, get_logo_error_callback) {
        return this.GetZoneEffect(device_serial, Constants.LIGHTING_ZONES.LOGO, get_logo_callback, get_logo_error_callback);
    }
    async GetLogoBrightness(device_serial, get_logo_brightness_callback, get_logo_brightness_error_callback) {
        return this.GetZoneBrightness(device_serial, Constants.LIGHTING_ZONES.LOGO, get_logo_brightness_callback, get_logo_brightness_error_callback);
    }
    async GetLogoEffectColors(device_serial, get_logo_colors_callback, get_logo_colors_error_callback) {
        return this.GetZoneEffectColors(device_serial, Constants.LIGHTING_ZONES.LOGO, get_logo_colors_callback, get_logo_colors_error_callback);
    }
    async SetLogoBreathDual(device_serial,
        set_logo_breath_dual_callback,
        set_logo_breath_dual_error_callback,
        red1, green1, blue1,
        red2, green2, blue2) {
        return this.SetZoneBreathDual(device_serial, Constants.LIGHTING_ZONES.LOGO,
            set_logo_breath_dual_callback, set_logo_breath_dual_error_callback,
            red1, green1, blue1, red2, green2, blue2);
    }
    async SetLogoBreathRandom(device_serial,
        set_logo_breath_random_callback,
        set_logo_breath_random_error_callback) {
        return this.SetZoneBreathRandom(device_serial, Constants.LIGHTING_ZONES.LOGO,
            set_logo_breath_random_callback, set_logo_breath_random_error_callback);
    }
    async SetLogoBreathSingle(device_serial,
        set_logo_breath_single_callback,
        set_logo_breath_single_error_callback,
        red, green, blue) {
        return this.SetZoneBreathSingle(device_serial, Constants.LIGHTING_ZONES.LOGO,
            set_logo_breath_single_callback, set_logo_breath_single_error_callback,
            red, green, blue);
    }
    async SetLogoBrightness(device_serial,
        set_logo_brightness_callback,
        set_logo_brightness_error_callback,
        brightness) {
        return this.SetZoneBrightness(device_serial, Constants.LIGHTING_ZONES.LOGO,
            set_logo_brightness_callback, set_logo_brightness_error_callback, brightness);
    }
    async SetLogoNone(device_serial,
        set_logo_none_callback,
        set_logo_none_error_callback) {
        return this.SetZoneNone(device_serial, Constants.LIGHTING_ZONES.LOGO,
            set_logo_none_callback, set_logo_none_error_callback);
    }
    async SetLogoReactive(device_serial,
        set_logo_reactive_callback,
        set_logo_reactive_error_callback,
        red, green, blue, speed) {
        return this.SetZoneReactive(device_serial, Constants.LIGHTING_ZONES.LOGO,
            set_logo_reactive_callback, set_logo_reactive_error_callback,
            red, green, blue, speed);
    }
    async SetLogoSpectrum(device_serial,
        set_logo_spectrum_callback,
        set_logo_spectrum_error_callback) {
        return this.SetZoneSpectrum(device_serial, Constants.LIGHTING_ZONES.LOGO,
            set_logo_spectrum_callback, set_logo_spectrum_error_callback);
    }
    async SetLogoStatic(device_serial,
        set_logo_static_callback,
        set_logo_static_error_callback,
        red, green, blue) {
        return this.SetZoneStatic(device_serial, Constants.LIGHTING_ZONES.LOGO,
            set_logo_static_callback, set_logo_static_error_callback,
            red, green, blue);
    }
    //LOGO LIGHT END
}



export class RazerDevice {
    _device_serial = "";
    _device_name = "";
    _device_type = "";
    _is_online = false;

    //Battery
    _is_charging = false;
    _has_get_battery_method = undefined;
    _power_level = 0;
    _power_level_history = [];

    //DPI
    _onboard_dpis = [];
    _onboard_dpis_xy = [];
    _current_dpi = -1;
    _current_dpi_xy = [];
    _hotkey_dpi_index = 0;
    _max_dpi = -1;

    //Logo Rgb
    _brightness = 0;
    _color1 = [];
    _color2 = [];
    _color3 = [];
    _effect = "";
    _speed = 0;
    _has_get_logo_effect_method = undefined;
    _has_logo_static_method = undefined;
    _has_logo_spectrum_method = undefined;
    _has_logo_brightness_method = undefined;
    _has_logo_none_method = undefined;
    _has_logo_breathing_single_method = undefined;
    _has_logo_breathing_dual_method = undefined;
    _has_logo_reactive_method = undefined;
    _has_logo_breathe_random_method = undefined;
}

