// When the app asks for a backup folder, and what it says while no backups are
// being made (developer, 2026-12-26: it must be very clear, but not required).

/** Ask right after the data folder, once: not again after "Continue without backups". */
export const asksForBackupFolder = (settings) => !settings.backupFolder && !settings.withoutBackups;

/**
 * What Home and the pedals' pages say about backups, or null if they're being made.
 * @param settings the data folder's settings
 * @param isOpen the backup folder can be used now
 * @param problem why the last backup failed, or null
 * @returns {{ kind: "problem"|"warn", text: string, choose?: boolean } | null} `choose`: with a button to choose a folder
 */
export function backupNotice(settings, isOpen, problem) {
  if (problem) return { kind: "problem", text: problem };
  if (!settings.backupFolder) return { kind: "warn", text: "No backups are being made.", choose: true };
  return isOpen ? null : { kind: "warn", text: `The backup folder “${settings.backupFolder.name}” isn't open, so no backups are being made. Open it on the Backup page.` };
}
