import express from "express";
import multer from "multer";
import { exec } from "child_process";
import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";

const app = express();
const PORT = process.env.PORT || 3000;

const upload = multer({ dest: "uploads/" });

app.use(express.json());

app.post("/generate-timecode", async (req, res) => {
  const duration = parseInt(req.query.duration || "60", 10);
  const frameRate = req.query.frameRate || "30";

  const filename = `timecode-${uuidv4()}.wav`;
  const outputPath = path.join("outputs", filename);

  try {
    // FFmpeg command to generate SMPTE LTC tone
    const command = `ffmpeg -f lavfi -i "smptebars=s=1280x720:rate=${frameRate}" -f lavfi -t ${duration} -i "sine=frequency=1000:sample_rate=48000" -map 1:a -c:a pcm_s16le -ar 48000 -ac 1 ${outputPath}`;

    exec(command, (err, stdout, stderr) => {
      if (err) {
        console.error("FFmpeg error:", stderr);
        return res.status(500).json({ error: "Failed to generate timecode track." });
      }

      res.download(outputPath, filename, (err) => {
        if (err) {
          console.error("Download error:", err);
        }

        // Clean up
        fs.unlink(outputPath, () => {});
      });
    });
  } catch (error) {
    console.error("Server error:", error);
    res.status(500).json({ error: "Internal server error." });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Timecode generator running on http://localhost:${PORT}`);
});
