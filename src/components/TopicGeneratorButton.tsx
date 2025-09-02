
import React, { useState } from 'react';
import { ScenarioGeneratorModal } from './ScenarioGeneratorModal';

interface TopicGeneratorButtonProps {
  character: string;
  onScenarioSelect: (scenario: string) => void;
  onDeductMessage: () => Promise<boolean>;
  className?: string;
}

export const TopicGeneratorButton: React.FC<TopicGeneratorButtonProps> = ({
  character,
  onScenarioSelect,
  onDeductMessage,
  className = ''
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        className={`
          inline-flex items-center px-4 py-2 rounded-lg
          bg-gradient-to-r from-purple-600/20 to-pink-600/20 
          border border-purple-500/30 
          text-purple-300 hover:text-purple-200
          hover:from-purple-600/30 hover:to-pink-600/30
          hover:border-purple-400/50
          transition-all duration-200
          text-sm font-medium
          ${className}
        `}
      >
        <span className="mr-2">✨</span>
        Generate Topic
      </button>

      <ScenarioGeneratorModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        character={character}
        onScenarioSelect={onScenarioSelect}
        onDeductMessage={onDeductMessage}
      />
    </>
  );
};
