import { describe, expect, it } from "vitest";
import { pairCommand, pairDevice, parseLinks, parsePairings } from "../src/tools/pair.js";
import { InputError } from "../src/ssh.js";
import { CURRENT } from "../src/server-cli.js";
import { LEGACY_V1 } from "../src/legacy-v1/index.js";
import { FakeSsh } from "./fakes.js";

// Wording of `cinevia-server pairing` (server repository, pairing command)
const TWO = `2 devices want to pair:

  "Living room" (TV, tvOS 26.2)
    Code:       381 204
    Identifier: K7-XQ  (if the device shows an identifier, it must match)
    Valid:      4 minutes left

  "iPhone" (phone)
    Code:       902 117
    Valid:      45 seconds left, already approved

Next steps:
  - enter the code on the device, or
  - approve it here (the device then pairs by itself):
      sudo cinevia-server pairing confirm 381204
An unknown device? Do nothing, the request expires after 5 minutes.`;

const LINK = `Open this link in the browser (valid for 15 minutes, once):

  https://192.168.1.20:8443/web/#/sign-in/abc123XYZ

If it does not work, one of these:
  https://raspberrypi.local:8443/web/#/sign-in/abc123XYZ`;

describe("reading server output", () => {
  it("waiting pairings", () => {
    expect(parsePairings(TWO)).toEqual([
      { device: `"Living room" (TV, tvOS 26.2)`, code: "381204", deviceId: "K7-XQ", validity: "4 minutes left" },
      { device: `"iPhone" (phone)`, code: "902117", validity: "45 seconds left, already approved" },
    ]);
    expect(parsePairings("No device is waiting for pairing right now.")).toEqual([]);
  });
  it("web-link", () => {
    expect(parseLinks(LINK)).toEqual(["https://192.168.1.20:8443/web/#/sign-in/abc123XYZ", "https://raspberrypi.local:8443/web/#/sign-in/abc123XYZ"]);
  });
});

describe("pairCommand", () => {
  const P = CURRENT.pairing, L = LEGACY_V1.pairing;
  it("prefers the current sub-command, falls back to version 1.0", () => {
    expect(pairCommand("show")).toBe(`if cinevia-server ${P} --help >/dev/null 2>&1; then sudo -n cinevia-server ${P}; else sudo -n cinevia-server ${L}; fi`);
    expect(pairCommand("wait")).toContain(`sudo -n cinevia-server ${P} ${CURRENT.pairingWait};`);
    expect(pairCommand("wait")).toContain(`sudo -n cinevia-server ${L} ${LEGACY_V1.pairingWait};`);
    expect(pairCommand("web-link")).toBe(`sudo -n cinevia-server ${CURRENT.webLink}`);
  });
  it("code: six digits only", () => {
    expect(pairCommand("confirm", "381 204")).toContain(`sudo -n cinevia-server ${P} ${CURRENT.pairingConfirm} 381204;`);
    expect(pairCommand("confirm", "381204; reboot")).toContain(`${CURRENT.pairingConfirm} 381204;`);
    expect(pairCommand("confirm", "381204; reboot")).not.toContain("reboot");
    expect(() => pairCommand("confirm", "12345")).toThrow(InputError);
  });
});

describe("pairDevice", () => {
  it("returns code and device", async () => {
    const ssh = new FakeSsh([[/pairing/, { stdout: TWO }]]);
    const r = await pairDevice(ssh, { host: "raspberrypi.local" }, "show", undefined);
    expect(r).toMatch(/"Living room" \(TV, tvOS 26\.2\): code 381 204, identifier K7-XQ \(4 minutes left\)/);
    expect(r).toMatch(/https:\/\/raspberrypi\.local:8443\/web\//);
  });
  it("web-link", async () => {
    const ssh = new FakeSsh([[/web-link/, { stdout: LINK }]]);
    const r = await pairDevice(ssh, { host: "pi" }, "web-link", undefined);
    expect(r).toMatch(/One-time link .*sign-in\/abc123XYZ/);
  });
  it("sudo with password: command for the user's own terminal", async () => {
    const ssh = new FakeSsh([[/./, { code: 1, stderr: "sudo: a password is required" }]]);
    const r = await pairDevice(ssh, { host: "pi", user: "pi" }, "show", undefined);
    expect(r).toContain(`ssh -t pi@pi 'if cinevia-server ${CURRENT.pairing} --help >/dev/null 2>&1; then sudo cinevia-server ${CURRENT.pairing}; else sudo cinevia-server ${LEGACY_V1.pairing}; fi'`);
  });
  it("not installed", async () => {
    const ssh = new FakeSsh([[/./, { code: 1, stderr: "sudo: cinevia-server: command not found" }]]);
    expect(await pairDevice(ssh, { host: "pi" }, "show", undefined)).toMatch(/not installed/);
  });
  it("no device waiting", async () => {
    const ssh = new FakeSsh([[/./, { stdout: "No device is waiting to pair.\n" }]]);
    expect(await pairDevice(ssh, { host: "pi" }, "show", undefined)).toMatch(/action=wait/);
  });
});

describe("pairCommand on a machine", () => {
  it("a current server gets the current sub-commands", async () => {
    const { fakeBin } = await import("./shell-fakes.js");
    const bin = fakeBin({ "cinevia-server": `case "$1" in ${CURRENT.pairing}) exit 0 ;; *) echo "unknown: $1" >&2; exit 64 ;; esac` });
    expect(bin.run(pairCommand("confirm", "381204")).calls).toContain(`cinevia-server ${CURRENT.pairing} ${CURRENT.pairingConfirm} 381204`);
    expect(bin.run(pairCommand("wait")).calls).toContain(`cinevia-server ${CURRENT.pairing} ${CURRENT.pairingWait}`);
  });
});
