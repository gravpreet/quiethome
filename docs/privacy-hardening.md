# Optional: make the TV itself quieter

The launcher only controls the home screen. Samsung TVs also collect viewing data and show ads at
the system level. These steps are optional and independent of the launcher. Start with the safe
ones.

## Safe (TV settings menus)

1. **Decline the data agreements.** Settings → Support → Terms & Policy (or *Privacy Choices*).
   Turn off *Viewing Information Services*, *Interest-Based Advertisement*, and *Voice Recognition
   Services*. They are named slightly differently each year.
2. **Turn off "Auto Run" for Samsung TV Plus**, where the menu offers it.
3. **Use a filtering DNS.** Settings → General → Network → Network Status → IP Settings → DNS →
   Enter manually. For example, AdGuard DNS: `94.140.14.14`. This blocks many ad and telemetry hosts for the
   TV only. Streaming apps still work.
4. **Turn off Developer Mode** once you're finished installing (Apps → 12345 → Off).

## Router: give the TV its own network

Most home routers have a **guest** or **IoT** network. Putting the TV on it means that even if the
TV or one of its apps misbehaves, it can't see your computers, phones or file shares.

1. In your router's app or admin page, turn on the guest/IoT network (give it its own password).
2. Make sure **client isolation** / "allow guests to see each other" is set so guests can't reach
   your main network. Internet access stays on.
3. On the TV: Settings → General → Network → Open Network Settings → pick the new network.

Two catches:
- Your computer must be on the **same** network as the TV to install or update the launcher. Join
  the guest network from your computer for that, or move the TV back temporarily.
- Casting from phones (AirPlay, YouTube cast) only works from devices on the same network.

## Advanced (be careful: it's someone's TV)

Pre-installed store apps that you never use can be removed over the Developer Mode connection. The
regular `tizen uninstall` can't see them. On the tested TV this worked:

```bash
~/tizen-studio/tools/sdb connect <TV_IP>
~/tizen-studio/tools/sdb shell 0 vd_appuninstall <package-id>
```

- List package IDs first and make sure of each one before you remove it. Don't remove anything
  whose purpose you don't know. System components can break inputs, the menu or updates.
- On the tested TV, Samsung TV Plus is `com.samsung.tv.tvPlusDeeplinker` and the ad player is
  `adplatform`. IDs may differ on yours.
- Most removed apps can be reinstalled from the Samsung app store. A factory reset restores everything.

There is no root access on retail TVs. Don't try to work around that.
