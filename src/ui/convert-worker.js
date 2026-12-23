import { convertNam } from "../core/nam-convert.js";

self.onmessage = ({ data: { pedal, text } }) => {
  try {
    const { data } = convertNam(pedal, text, (progress) => self.postMessage({ progress }));
    self.postMessage({ result: data });
  } catch (e) {
    self.postMessage({ error: e.message });
  }
};
