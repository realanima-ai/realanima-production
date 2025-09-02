
import React, { useState } from 'react';
import { Button } from './ui/button';

interface ScenarioGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  character: string;
  onScenarioSelect: (scenario: string) => void;
  onDeductMessage: () => Promise<boolean>;
}

export const ScenarioGeneratorModal: React.FC<ScenarioGeneratorModalProps> = ({
  isOpen,
  onClose,
  character,
  onScenarioSelect,
  onDeductMessage
}) => {
  const [scenarios, setScenarios] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [selectedScenario, setSelectedScenario] = useState<string | null>(null);

  if (!isOpen) return null;

  const generateScenarios = async () => {
    try {
      setIsGenerating(true);
      
      // Deduct message credit first
      const canProceed = await onDeductMessage();
      if (!canProceed) {
        setIsGenerating(false);
        return;
      }

      const response = await fetch('/api/conversation/generate-scenarios', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token') || 'demo'}`
        },
        body: JSON.stringify({ character })
      });

      if (!response.ok) {
        throw new Error('Failed to generate scenarios');
      }

      const data = await response.json();
      setScenarios(data.scenarios);
      setHasGenerated(true);
    } catch (error) {
      console.error('Error generating scenarios:', error);
      // Reset scenarios on error
      setScenarios([]);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleScenarioClick = (scenario: string) => {
    setSelectedScenario(scenario);
  };

  const handleUseScenario = () => {
    if (selectedScenario) {
      onScenarioSelect(selectedScenario);
      onClose();
      // Reset modal state
      setScenarios([]);
      setHasGenerated(false);
      setSelectedScenario(null);
    }
  };

  const handleRegenerate = () => {
    setScenarios([]);
    setHasGenerated(false);
    setSelectedScenario(null);
    generateScenarios();
  };

  const handleClose = () => {
    onClose();
    // Reset modal state
    setScenarios([]);
    setHasGenerated(false);
    setSelectedScenario(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 modal-overlay flex items-center justify-center p-4"
      onClick={handleClose}
    >
      <div
        className="rounded-xl border border-purple-500/30 bg-gray-950/95 backdrop-blur-md shadow-2xl w-full max-w-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold text-white">Generate Conversation Topic</h3>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-white transition-colors"
            >
              ✕
            </button>
          </div>

          <div className="text-gray-300 mb-6">
            Generate AI-powered conversation scenarios for your chat with{' '}
            <span className="text-purple-400 font-medium capitalize">{character}</span>.
            <div className="text-sm text-yellow-400 mt-2">
              💸 Costs 1 message credit
            </div>
          </div>

          {!hasGenerated ? (
            <div className="text-center">
              <Button
                onClick={generateScenarios}
                disabled={isGenerating}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-medium px-8 py-3 rounded-lg"
              >
                {isGenerating ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Generating...
                  </>
                ) : (
                  'Generate Topics ✨'
                )}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-sm font-medium text-gray-400 mb-3">
                Choose a scenario to start your conversation:
              </div>
              
              {scenarios.map((scenario, index) => (
                <div
                  key={index}
                  onClick={() => handleScenarioClick(scenario)}
                  className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                    selectedScenario === scenario
                      ? 'border-purple-500 bg-purple-500/10 text-white'
                      : 'border-gray-600 bg-gray-800/50 text-gray-300 hover:border-purple-400 hover:bg-purple-500/5'
                  }`}
                >
                  <div className="text-sm leading-relaxed">{scenario}</div>
                </div>
              ))}

              <div className="flex justify-between space-x-3 mt-6">
                <Button
                  onClick={handleRegenerate}
                  variant="outline"
                  className="border-gray-600 text-gray-300 hover:bg-gray-800/50 flex-1"
                >
                  🔄 Regenerate
                </Button>
                <Button
                  onClick={handleUseScenario}
                  disabled={!selectedScenario}
                  className={`flex-1 ${
                    selectedScenario
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white'
                      : 'bg-gray-600 cursor-not-allowed opacity-75'
                  }`}
                >
                  Use This Topic
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
