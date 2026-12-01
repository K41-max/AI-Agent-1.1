// lib/nemotron.ts
import OpenAI from "openai";

if (!process.env.NVIDIA_API_KEY) {
  throw new Error("NVIDIA_API_KEY is not set");
}

export const nemotron = new OpenAI({
  baseURL: "https://integrate.api.nvidia.com/v1",
  apiKey: process.env.NVIDIA_API_KEY,
});

export const MODEL = "nvidia/nemotron-3-ultra-550b-a55b";
export const MODEL_FAST = "nvidia/nemotron-3-nano-30b-a3b";
