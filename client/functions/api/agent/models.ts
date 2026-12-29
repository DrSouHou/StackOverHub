interface Env {
  NVIDIA_API_KEY?: string;
  NVIDIA_MODEL?: string;
  NVIDIA_ENABLE_THINKING?: string;
}

const MODELS = [
  {
    id: 'nvidia/nemotron-3.5-lightning-30b-a3b',
    label: 'Nemotron 3.5 Lightning 30B',
    supportsThinking: true,
    description: 'Fast low-latency coding & chat assistant (default)',
  },
  {
    id: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
    label: 'Nemotron 3.5 Super 120B',
    supportsThinking: true,
    description: 'Flagship 120B reasoning & coding model',
  },
  {
    id: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning',
    label: 'Nemotron 3 Nano Omni 30B',
    supportsThinking: true,
    description: 'Step-by-step reasoning & debugging model',
  },
  {
    id: 'qwen/qwen4-35b-a3b',
    label: 'Qwen 4 35B A3B',
    supportsThinking: true,
    description: 'Strong multilingual & technical coding model',
  },
];

export const onRequestGet = async (context: { env: Env }) => {
  const configured = Boolean((context.env.NVIDIA_API_KEY || '').trim());
  const defaultModel = (context.env.NVIDIA_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b').trim();
  const enableThinkingDefault = (context.env.NVIDIA_ENABLE_THINKING || 'true').toLowerCase() !== 'false';

  return new Response(
    JSON.stringify({
      provider: configured ? 'nvidia-nim' : 'local-fallback',
      configured,
      defaultModel,
      enableThinkingDefault,
      models: MODELS,
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    }
  );
};
