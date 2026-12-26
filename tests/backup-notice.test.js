// The question about a backup folder, and the warning while no backups are being made.
import assert from "node:assert/strict";
import test from "node:test";
import { hasData } from "../src/core/backup.js";
import { newRecord } from "../src/core/record.js";
import { Store } from "../src/core/store.js";
import { FakeFolder } from "../src/dev/fake-folder.js";
import { asksForBackupFolder, backupNotice } from "../src/ui/backup-notice.js";

test("a new data folder asks for a backup folder once; the answer is kept", async () => {
  const dir = new FakeFolder();
  const store = await Store.open(dir);
  assert.equal(asksForBackupFolder(store.settings), true);
  await store.saveSettings({ withoutBackups: true });
  const later = await Store.open(dir);
  assert.equal(asksForBackupFolder(later.settings), false);
  // The warning doesn't go away with the question.
  assert.deepEqual(backupNotice(later.settings, false, null), { kind: "warn", text: "No backups are being made.", choose: true });

  await later.saveSettings({ backupFolder: { name: "Safe" }, withoutBackups: undefined }); // as app.js does
  const last = await Store.open(dir);
  assert.equal(asksForBackupFolder(last.settings), false);
  assert.ok(!("withoutBackups" in last.settings));
  assert.equal(backupNotice(last.settings, true, null), null);
});

test("a backup folder that isn't open, and a failed backup, are said; a failure comes first", () => {
  const settings = { backupFolder: { name: "Safe" } };
  assert.match(backupNotice(settings, false, null).text, /“Safe” isn't open, so no backups are being made/);
  assert.ok(!backupNotice(settings, false, null).choose);
  assert.deepEqual(backupNotice(settings, true, "It failed."), { kind: "problem", text: "It failed." });
});

test("a new data folder has nothing to back up, until a file or a pedal is recorded", async () => {
  const store = await Store.open(new FakeFolder());
  assert.equal(hasData(store), false);
  await store.saveRecord(null, newRecord("GP-50", "Mine"));
  assert.equal(hasData(store), true);
});
