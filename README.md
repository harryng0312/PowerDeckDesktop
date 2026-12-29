# PowerDeck Desktop

A window for the PowerDeck Decky plugin, for Desktop Mode: TDP, PPT, CPU, GPU
and fan control with mouse or touch.

It does not touch the hardware. It sends the same calls as the Quick Access
panel to the running plugin, over `/run/powerdeck-desktop.sock`, which only the
user Decky was installed for can open. So there is one set of profiles, and
nothing for the two to fight over.

## Requirements

- Decky Loader running, with the PowerDeck build that opens the socket.

Install the plugin before this app: download
[PowerDeck_ppt_fan.zip](https://github.com/harryng0312/PowerDeck/releases/latest/download/PowerDeck_ppt_fan.zip)
and use Decky's "Install Plugin from ZIP File". The source is in
[harryng0312/PowerDeck, `develop` branch](https://github.com/harryng0312/PowerDeck/tree/develop#desktop-mode-app).

## Install

Download [PowerDeck_desktop.tar.gz](https://github.com/harryng0312/PowerDeckDesktop/releases/latest/download/PowerDeck_desktop.tar.gz)
(Linux x86_64), then:

```bash
tar -xzf PowerDeck_desktop.tar.gz
bash PowerDeckDesktop/install.sh
```

Remove it with `bash PowerDeckDesktop/install.sh --uninstall`.

## Differences from the panel in Gaming Mode

- Installing and updating the plugin stays in Gaming Mode.
- Controller emulation and ROG Ally controls are not offered.
- Games are shown by their Steam id rather than by name.
- Mouse and touch only; controller buttons are not handled.

## Build

```bash
git clone -b develop https://github.com/harryng0312/PowerDeck.git
git clone https://github.com/harryng0312/PowerDeckDesktop.git
cd PowerDeckDesktop
./package.sh
```

The interface is built from `../PowerDeck/src`, so the two folders must sit side
by side. `ui/` holds the stand-ins for Steam's controls; `npm test` runs the
app's tests.
