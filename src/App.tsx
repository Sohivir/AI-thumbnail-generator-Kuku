import { useState, useRef } from "react";
import { Toaster, toast } from "sonner";
import Together from "together-ai";
import { Rnd } from "react-rnd";
import dotenv from 'dotenv'
dotenv.config()

const together = new Together({
  apiKey: process.env.TOGETHER_AI_API_KEY,
});


export default function App() {
  const [title, setTitle] = useState("");
  const [conceptNote, setConceptNote] = useState("");
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [titleImageSrc, setTitleImageSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [containsTitle, setContainsTitle] = useState(false);
  const [showOverlay, setShowOverlay] = useState(false);
  const [imagePosition, setImagePosition] = useState({ x: 50, y: 50 });
  const [imageSize, setImageSize] = useState({ width: 200, height: 100 });
  const imageRef = useRef<HTMLDivElement>(null);
  const [title_SD, setTitle_SD] = useState("");


  const handleDeleteTitle = () => {
    setTitleImageSrc(null);
    setShowOverlay(false);
  };
  
  const generateImage = async () => {
    try {
      setLoading(true);
  
      // Step 1: Get prompts from OpenAI
      const promptRes = await fetch("http://localhost:5000/generate_prompts/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, conceptNote }),
      });
      if (!promptRes.ok) {
        const errorText = await promptRes.text(); // Might be HTML if 500
        console.error("Backend error response:", errorText);
        throw new Error("Failed to generate prompts");
      }
  
      const { concept_SD, title_SD } = await promptRes.json();
      console.log("Generated Prompts:", title_SD, concept_SD);
  
      // Step 2: Use TogetherAI to generate the main image
      const response = await together.images.create({
        model: "black-forest-labs/FLUX.1-schnell-Free",
        prompt: concept_SD,
        width: 1024,
        height: 768,
        steps: 4,
        n: 1,
        response_format: "b64_json",
      });
  
      const b64 = response.data[0].b64_json;
      const base64ImageUrl = `data:image/png;base64,${b64}`;
      setImageSrc(base64ImageUrl);
  
      // Store the title_SD prompt for later use (when user clicks "Add Title")
      setTitle_SD(title_SD); // <-- You’ll need to define a state for this
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate image.");
    } finally {
      setLoading(false);
    }
  };
  

  const sendToBgRemover = async (base64: string): Promise<string | null> => {
    try {
      const res = await fetch("http://localhost:5000/remove_bg/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ base64 }), // Not the full data URL, just the b64 string
      });
  
      if (!res.ok) throw new Error("Failed to remove background");
  
      const blob = await res.blob();
      return URL.createObjectURL(blob);
    } catch (err) {
      console.error(err);
      toast.error("Background removal failed");
      return null;
    }
  };
  
  

  const downloadImage = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 768;
    const ctx = canvas.getContext("2d");

    const image = new Image();
    image.onload = () => {
      ctx?.drawImage(image, 0, 0);

      const overlayImg = document.getElementById("title-overlay")?.querySelector("img");
      if (overlayImg && ctx) {
        const { x, y } = imagePosition;
        const { width, height } = imageSize;
        ctx.drawImage(overlayImg, x, y, width, height);
      }

      const link = document.createElement("a");
      link.download = "thumbnail.png";
      link.href = canvas.toDataURL();
      link.click();
    };
    image.src = imageSrc!;
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <Toaster />
      <h1 className="text-3xl font-bold">🎨 AI Thumbnail Generator</h1>

      <div className="space-y-4">
        <input
          className="w-full p-2 border rounded"
          type="text"
          placeholder="Enter Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          className="w-full p-2 border rounded"
          rows={4}
          placeholder="Enter Concept Note"
          value={conceptNote}
          onChange={(e) => setConceptNote(e.target.value)}
        />
        <button
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          onClick={generateImage}
          disabled={loading}
          
        >
          
          {loading ? "Generating..." : "Generate Image"}
        </button>
      </div>

      {imageSrc && (
        <div className="relative border p-2 w-fit mx-auto" ref={imageRef}>
          <img src={imageSrc} alt="Generated" className="max-w-full" />

          {showOverlay && titleImageSrc && (
            <>
              
            <button
              onClick={handleDeleteTitle}
              className="absolute top-2 right-2 bg-red-600 text-white px-2 py-1 rounded z-50 hover:bg-red-700"
            >
              ❌ Delete Title
            </button>
            
            <Rnd
            id="title-overlay"
            size={imageSize}
            position={imagePosition}
            onDragStop={(_, d) => setImagePosition({ x: d.x, y: d.y })}
            onResizeStop={(_, __, ref, ___, position) => {
              setImageSize({
                width: parseInt(ref.style.width),
                height: parseInt(ref.style.height),
              });
              setImagePosition(position);
            }}
            bounds="parent"
            enableResizing={{
              top: true,
              right: true,
              bottom: true,
              left: true,
              topRight: true,
              bottomRight: true,
              bottomLeft: true,
              topLeft: true,
            }}
            style={{
              //border: '1px dashed #aaa',
              padding: 2,
            }}
          >
            <img
              src={titleImageSrc}
              alt="Overlay Title"
              className="w-full h-full object-contain"
            />
          </Rnd>
          </>
          )}
        </div>
      )}

      {imageSrc && (
        <div className="space-y-2">
          <label className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={containsTitle}
              onChange={(e) => setContainsTitle(e.target.checked)}
            />
            <span>Does the image contain the title?</span>
          </label>

          {containsTitle && (
            <button
              onClick={downloadImage}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
            >
              📥 Download Image
            </button>
          )}

          {!containsTitle && (
            <button
              onClick={async () => {
                if (!title) return toast.error("Title can't be empty");

                try {
                  setLoading(true);
                  const response = await together.images.create({
                    model: "black-forest-labs/FLUX.1-schnell-Free",
                    prompt: title_SD,
                    width: 1024,
                    height: 768,
                    steps: 4,
                    n: 1,
                    response_format: "b64_json",
                  });

                  const b64 = response.data[0].b64_json;
                  const base64ImageUrl = `data:image/png;base64,${b64}`;
                  //setTitleImageSrc(base64ImageUrl); 
                  const bgRemovedUrl = await sendToBgRemover(b64);

                  if (bgRemovedUrl) {
                    setTitleImageSrc(bgRemovedUrl);
                    setShowOverlay(true);
                    toast.success("Title image generated and background removed!");
                  }
                } catch (err) {
                  console.error(err);
                  toast.error("Failed to generate title-based image.");
                } finally {
                  setLoading(false);
                }
              }}
              className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700"
            >
              ➕ Add Title
            </button>
          )}
        </div>
      )}
    </div>
  );
}
