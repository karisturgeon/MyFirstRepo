interface Props {
  transcript: string;
  interimTranscript: string;
  detectedWords: string[];
  isListening: boolean;
  isCollapsed?: boolean;
}

export function TranscriptPanel({
  transcript,
  interimTranscript,
  detectedWords,
  isListening,
  isCollapsed = false,
}: Props) {
  // Last 20 words of final transcript
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  const displayWords = words.slice(-20).join(' ');

  const recentDetected = detectedWords.slice(-3);
  const extraCount = detectedWords.length > 3 ? detectedWords.length - 3 : 0;

  if (isCollapsed) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 rounded-lg text-xs text-gray-500 dark:bg-gray-800 dark:text-gray-400">
        <span
          className={[
            'w-2 h-2 rounded-full flex-shrink-0',
            isListening ? 'bg-red-500 animate-pulse-slow motion-reduce:animate-none' : 'bg-gray-400',
          ].join(' ')}
          aria-hidden="true"
        />
        {isListening ? 'Listening...' : 'Paused'}
        {recentDetected.length > 0 && (
          <span className="ml-auto text-green-600 font-medium dark:text-green-400">
            ✨ {recentDetected[recentDetected.length - 1]}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="bg-gray-100 rounded-xl p-3 space-y-2 dark:bg-gray-800">
      <div className="flex items-center gap-2">
        <span
          className={[
            'w-3 h-3 rounded-full flex-shrink-0',
            isListening ? 'bg-red-500 animate-pulse-slow motion-reduce:animate-none' : 'bg-gray-400 dark:bg-gray-600',
          ].join(' ')}
          aria-hidden="true"
        />
        <span className="text-xs font-medium text-gray-600 dark:text-gray-300">
          {isListening ? '🎤 Listening...' : '🎤 Paused'}
        </span>
      </div>

      <div className="text-xs text-gray-600 dark:text-gray-300 min-h-[32px]">
        {displayWords || (isListening ? 'Waiting for speech...' : '')}
        {interimTranscript && (
          <span className="text-gray-400 dark:text-gray-500 italic"> {interimTranscript}</span>
        )}
      </div>

      {detectedWords.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-gray-200 dark:border-gray-700">
          <span className="text-xs text-gray-400 dark:text-gray-500">Detected:</span>
          {recentDetected.map((word, i) => (
            <span
              key={`${word}-${i}`}
              className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full dark:bg-green-900/50 dark:text-green-300"
            >
              ✨ {word}
            </span>
          ))}
          {extraCount > 0 && (
            <span className="text-xs text-gray-400 dark:text-gray-500">+{extraCount} more</span>
          )}
        </div>
      )}
    </div>
  );
}
