import React from 'react';
import { FolderPlus } from 'lucide-react';
import { CueBank } from '../types/soundboard';

interface BankTabsProps {
  banks: CueBank[];
  activeBankId: string;
  onSelectBank: (id: string) => void;
  onManageBanks: () => void;
}

export const BankTabs: React.FC<BankTabsProps> = ({
  banks,
  activeBankId,
  onSelectBank,
  onManageBanks,
}) => {
  const row1 = banks.filter((b) => b.row === 1);
  const row2 = banks.filter((b) => b.row === 2);

  const renderTab = (bank: CueBank) => {
    const active = bank.id === activeBankId;
    return (
      <button
        key={bank.id}
        type="button"
        onClick={() => onSelectBank(bank.id)}
        className={`flex-1 min-w-[96px] h-8 px-2 rounded-[3px] border text-[11px] font-display font-bold tracking-wide leading-tight transition-all cursor-pointer truncate whitespace-nowrap ${
          active
            ? 'bg-orange-500 border-orange-300 text-zinc-950 shadow-[0_0_12px_rgba(249,115,22,0.35),inset_0_1px_0_rgba(255,255,255,0.45)]'
            : 'bg-[#1B1B20] border-zinc-700/90 text-zinc-200 hover:bg-[#25252C] hover:border-orange-500/60 hover:text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
        }`}
        title={`${bank.name} (${bank.pads.length} cues)`}
      >
        {bank.shortLabel}
      </button>
    );
  };

  return (
    <div
      aria-label="Event cue banks"
      className="bg-[#0D0D10] border-b border-zinc-800 px-2 py-1.5 flex flex-col gap-1 shrink-0"
    >
      <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
        {row1.map(renderTab)}
        <button
          type="button"
          onClick={onManageBanks}
          className="h-8 px-2.5 rounded-[3px] border border-dashed border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-orange-500 hover:text-orange-400 flex items-center gap-1 text-[11px] font-medium shrink-0 cursor-pointer transition-colors"
          title="Add or manage event banks"
        >
          <FolderPlus className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Banks</span>
        </button>
      </div>
      {row2.length > 0 && (
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {row2.map(renderTab)}
        </div>
      )}
    </div>
  );
};
