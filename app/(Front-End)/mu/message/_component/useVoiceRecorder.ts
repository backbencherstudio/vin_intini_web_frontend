"use client";

import { useEffect, useRef, useState } from "react";
import { Mp3Encoder } from "@breezystack/lamejs";
import toast from "react-hot-toast";

const WAVE_BAR_COUNT = 28;
const INITIAL_LEVELS = Array.from({ length: WAVE_BAR_COUNT }, () => 0.14);

export function useVoiceRecorder(
  onSend?: (blob: Blob) => Promise<void> | void,
  disabled = false,
) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordingBlob, setRecordingBlob] = useState<Blob | null>(null);
  const [recordedDuration, setRecordedDuration] = useState(0);
  const [audioLevels, setAudioLevels] = useState<number[]>(INITIAL_LEVELS);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const mp3EncoderRef = useRef<Mp3Encoder | null>(null);
  const mp3ChunksRef = useRef<BlobPart[]>([]);
  const lastWaveUpdateRef = useRef(0);
  const secondsRef = useRef(0);
  const cancelledRef = useRef(false);
  const unmountedRef = useRef(false);
  const disabledRef = useRef(disabled);
  const recordingSessionRef = useRef(0);
  const onSendRef = useRef(onSend);

  useEffect(() => {
    onSendRef.current = onSend;
  }, [onSend]);

  useEffect(() => {
    disabledRef.current = disabled;
  }, [disabled]);

  const cleanupAudioPipeline = () => {
    if (recorderTimerRef.current) {
      clearInterval(recorderTimerRef.current);
      recorderTimerRef.current = null;
    }
    processorRef.current?.disconnect();
    processorRef.current = null;
    mp3EncoderRef.current = null;
    if (audioContextRef.current) {
      void audioContextRef.current.close();
      audioContextRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  useEffect(() => {
    if (!disabled) return;
    cancelledRef.current = true;
    recordingSessionRef.current += 1;
    mp3ChunksRef.current = [];
    cleanupAudioPipeline();
  }, [disabled]);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      cancelledRef.current = true;
      recordingSessionRef.current += 1;
      cleanupAudioPipeline();
    };
  }, []);

  const startRecording = async () => {
    const session = ++recordingSessionRef.current;
    cancelledRef.current = false;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (
        unmountedRef.current ||
        cancelledRef.current ||
        disabledRef.current ||
        recordingSessionRef.current !== session
      ) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;

      const AudioCtx = window.AudioContext;
      const audioContext = new AudioCtx();
      audioContextRef.current = audioContext;

      const source = audioContext.createMediaStreamSource(stream);
      const processor = audioContext.createScriptProcessor(4096, 1, 1);
      const encoder = new Mp3Encoder(1, audioContext.sampleRate, 128);
      const silenceGain = audioContext.createGain();
      silenceGain.gain.value = 0;

      processorRef.current = processor;
      mp3EncoderRef.current = encoder;
      mp3ChunksRef.current = [];
      lastWaveUpdateRef.current = 0;
      secondsRef.current = 0;
      setAudioLevels(INITIAL_LEVELS);
      setRecordedDuration(0);
      setRecordingBlob(null);

      processor.onaudioprocess = (e) => {
        const pcm = e.inputBuffer.getChannelData(0);
        const ints = new Int16Array(pcm.length);
        let sumSquares = 0;
        for (let i = 0; i < pcm.length; i++) {
          const sample = pcm[i];
          sumSquares += sample * sample;
          ints[i] = Math.max(-1, Math.min(1, sample)) * 0x7fff;
        }
        const mp3 = encoder.encodeBuffer(ints);
        if (mp3.length > 0) mp3ChunksRef.current.push(new Uint8Array(mp3));

        const now = Date.now();
        if (now - lastWaveUpdateRef.current >= 90) {
          lastWaveUpdateRef.current = now;
          const rms = Math.sqrt(sumSquares / pcm.length);
          const normalized = Math.max(0.14, Math.min(1, rms * 5.2));
          setAudioLevels((prev) => [...prev.slice(1), normalized]);
        }
      };

      source.connect(processor);
      processor.connect(silenceGain);
      silenceGain.connect(audioContext.destination);

      setIsRecording(true);
      setRecordingSeconds(0);
      recorderTimerRef.current = setInterval(() => {
        secondsRef.current += 1;
        setRecordingSeconds(secondsRef.current);
      }, 1000);
    } catch (error: any) {
      console.error("Failed to start voice recording", error);
      const isDenied =
        error?.name === "NotAllowedError" ||
        error?.name === "PermissionDeniedError";
      toast.error(
        isDenied
          ? "Microphone permission is blocked. Please allow microphone access in your browser."
          : "Could not access microphone. Please check your audio device.",
      );
    }
  };

  const stopRecording = () => {
    setIsRecording(false);
    setRecordedDuration(secondsRef.current);
    if (recorderTimerRef.current) {
      clearInterval(recorderTimerRef.current);
      recorderTimerRef.current = null;
    }

    const processor = processorRef.current;
    const encoder = mp3EncoderRef.current;
    const audioContext = audioContextRef.current;
    const stream = streamRef.current;
    if (!processor || !encoder || !audioContext) return;
    const session = recordingSessionRef.current;

    setTimeout(() => {
      if (
        cancelledRef.current ||
        unmountedRef.current ||
        recordingSessionRef.current !== session
      ) {
        if (recordingSessionRef.current === session) {
          cleanupAudioPipeline();
          mp3ChunksRef.current = [];
        }
        return;
      }
      processor.disconnect();
      const tail = encoder.flush();
      if (tail.length > 0) mp3ChunksRef.current.push(new Uint8Array(tail));
      const blob = new Blob(mp3ChunksRef.current, { type: "audio/mp3" });
      processorRef.current = null;
      mp3EncoderRef.current = null;
      audioContextRef.current = null;
      void audioContext.close();
      stream?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      if (blob.size > 0) setRecordingBlob(blob);
    }, 300);
  };

  const cancelRecording = () => {
    cancelledRef.current = true;
    recordingSessionRef.current += 1;
    setIsRecording(false);
    setRecordingSeconds(0);
    setRecordedDuration(0);
    setRecordingBlob(null);
    setAudioLevels(INITIAL_LEVELS);
    mp3ChunksRef.current = [];
    cleanupAudioPipeline();
  };

  const toggleRecording = () => {
    if (disabled) return;
    if (isRecording && streamRef.current) {
      stopRecording();
    } else {
      setIsRecording(false);
      void startRecording();
    }
  };

  const sendRecording = async () => {
    if (!recordingBlob) return;
    await onSendRef.current?.(recordingBlob);
    setRecordingBlob(null);
    setRecordedDuration(0);
    setAudioLevels(INITIAL_LEVELS);
  };

  const discardRecording = () => {
    setRecordingBlob(null);
    setRecordedDuration(0);
    setAudioLevels(INITIAL_LEVELS);
  };

  const formatRecordingTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0");
    const s = Math.floor(seconds % 60)
      .toString()
      .padStart(2, "0");
    return `${m}:${s}`;
  };

  return {
    isRecording: !disabled && isRecording,
    recordingSeconds: disabled ? 0 : recordingSeconds,
    recordedDuration: disabled ? 0 : recordedDuration,
    recordingBlob: disabled ? null : recordingBlob,
    audioLevels: disabled ? INITIAL_LEVELS : audioLevels,
    toggleRecording,
    cancelRecording,
    sendRecording,
    discardRecording,
    formatRecordingTime,
  };
}
