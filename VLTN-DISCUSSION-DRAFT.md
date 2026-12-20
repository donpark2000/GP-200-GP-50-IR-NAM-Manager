# Draft: discussion post for grzmol/VLTN-Tone-Studio

Where: https://github.com/grzmol/VLTN-Tone-Studio/discussions (Ideas
category, if there is one). The repo's issue config says ideas start as a
discussion before they become an issue; blank issues are off.

Edit freely before posting: it's written in your voice. Delete this header.

---

**Title:** Idea: a local record of everything on the pedal, including IRs and SnapTones it can't send back

**The problem**

The pedal can list and rename its User IR and SnapTone slots, but it can't
send their contents back, and a `.prst` file doesn't hold them. If a
pedal's memory is lost (factory reset, a replacement unit), those files are
gone unless the user kept every one and remembers which slot each was in.

Tone Studio already gets part of the way: a TONE3000 tone keeps a link to
the slot it was sent to, and backups can be compared with the pedal and
restored.

**The idea**

A local database as the master copy of a pedal:

- every IR and SnapTone the app uploads, with its file and slot, whatever
  the file's source
- patches, global settings, and on the GP-200 the patch styles and user
  style names

From that, on connect, the app could compare the pedal with the database.
It would offer to update either one from the other, and say plainly which
items it can check (patches, settings, slot names) and which it only knows
as "last sent" (IR and SnapTone contents). It would also allow editing
with no pedal attached and pushing later, plus one-click export and
import of the whole database.

I suggested this to Valeton as well, with no answer so far.

**Where I am with it**

I'm starting a small separate project to work out whether this is
feasible: data model, audit, backup. It's GPL-3.0, like Tone Studio. I
have a GP-200 (firmware 1.8.0) and a GP-50 (firmware 1.1.0).

**Questions for you**

1. Is something like this in line with where you want Tone Studio to go?
   If so, I'd be glad to work toward contributing it rather than keeping
   it separate.
2. Your roadmap says GP-50 and GP-200 hardware verification is waiting on
   someone with the pedals. I have both. Would test runs and session logs from my units
   help? If you have a script of steps you'd like run, I can run it.

**Which pedals:** GP-50, GP-200 family
