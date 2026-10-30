import React, { useState } from 'react';
import {
  Users,
  Heart,
  ThumbsUp,
  ThumbsDown,
  Compass,
  GraduationCap,
  Trees,
  DollarSign,
  Car,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  AlertTriangle,
  MessageSquare,
  Lock,
  Unlock,
  Sparkles,
} from 'lucide-react';

interface FamilyMember {
  id: string;
  name: string;
  role: string;
  avatar: string;
  topPriority: string;
  weight: number; // 1-10
}

interface FamilyPropertyCandidate {
  id: string;
  title: string;
  locality: string;
  price: string;
  priceRaw: number;
  familyFitPct: number;
  votes: Record<string, 'approve' | 'reject' | 'undecided'>;
  commentsCount: number;
  vastuScore: number;
  budgetScore: number;
  schoolDistanceKm: number;
  parkProximityMeters: number;
  commuteMinsCyberCity: number;
  isUnlockedForVisit: boolean;
}

export const FamilyDecisionRoomView: React.FC = () => {
  const [members, setMembers] = useState<FamilyMember[]>([
    { id: 'f1', name: 'Papa (Rajesh)', role: 'Financial Head', avatar: 'RP', topPriority: 'Strict Budget & Resale Value', weight: 9 },
    { id: 'f2', name: 'Mummy (Sunita)', role: 'Vastu & Harmony', avatar: 'SP', topPriority: 'East Facing & Mandir Nook', weight: 8 },
    { id: 'f3', name: 'Pooja (Spouse)', role: 'Commute & Lifestyle', avatar: 'PS', topPriority: 'CyberCity Commute (<30m)', weight: 9 },
    { id: 'f4', name: 'Aarav (Kid)', role: 'Play & Academics', avatar: 'AS', topPriority: 'CBSE School & Green Parks', weight: 7 },
  ]);

  const [properties, setProperties] = useState<FamilyPropertyCandidate[]>([
    {
      id: 'p1',
      title: 'Park View City Heights 3BHK',
      locality: 'Sector 50, Gurugram',
      price: '₹ 1.85 Cr',
      priceRaw: 18500000,
      familyFitPct: 94,
      votes: { f1: 'approve', f2: 'approve', f3: 'approve', f4: 'approve' },
      commentsCount: 6,
      vastuScore: 95,
      budgetScore: 92,
      schoolDistanceKm: 1.4,
      parkProximityMeters: 80,
      commuteMinsCyberCity: 24,
      isUnlockedForVisit: true,
    },
    {
      id: 'p2',
      title: 'Golf Estate Luxury Park Residences',
      locality: 'Sector 65, Golf Course Ext',
      price: '₹ 2.95 Cr',
      priceRaw: 29500000,
      familyFitPct: 76,
      votes: { f1: 'reject', f2: 'approve', f3: 'approve', f4: 'approve' },
      commentsCount: 4,
      vastuScore: 88,
      budgetScore: 54, // Papa rejected over budget
      schoolDistanceKm: 3.2,
      parkProximityMeters: 120,
      commuteMinsCyberCity: 32,
      isUnlockedForVisit: false,
    },
  ]);

  const castVote = (propId: string, memberId: string, vote: 'approve' | 'reject') => {
    setProperties((prev) =>
      prev.map((p) => {
        if (p.id !== propId) return p;
        const newVotes = { ...p.votes, [memberId]: vote };
        const approveCount = Object.values(newVotes).filter((v) => v === 'approve').length;
        const isUnlocked = approveCount >= 3; // Majority approval rule
        return {
          ...p,
          votes: newVotes,
          isUnlockedForVisit: isUnlocked,
        };
      })
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40 uppercase tracking-wider font-mono">
              Family Decision Room™
            </span>
            <span className="text-xs text-slate-400">Collaborative Voting & Multi-Priority AI Fit</span>
          </div>
          <h2 className="text-2xl font-bold font-display tracking-tight text-white mt-1">
            Sharma Family Homebuying Room
          </h2>
          <p className="text-xs text-slate-400">
            Every family member's priorities (Budget, Vastu, Commute, Schools) combined into one unified AI Fit Score.
          </p>
        </div>

        <button className="self-start md:self-auto py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs flex items-center space-x-2 shadow-lg shadow-purple-600/30">
          <Users className="w-4 h-4" />
          <span>Invite Family Member</span>
        </button>
      </div>

      {/* Family Members Priority Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {members.map((m) => (
          <div key={m.id} className="p-4 rounded-2xl bg-[#101520] border border-slate-800 space-y-2.5 shadow-md">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 flex items-center justify-center font-bold text-xs text-white">
                {m.avatar}
              </div>
              <div>
                <h4 className="font-bold text-sm text-white">{m.name}</h4>
                <span className="text-[10px] text-slate-400">{m.role}</span>
              </div>
            </div>

            <div className="p-2.5 bg-[#161D2B] rounded-xl border border-slate-800 text-xs">
              <span className="text-[10px] uppercase font-bold text-purple-300 block mb-0.5">Top Focus</span>
              <span className="text-slate-200 font-medium">{m.topPriority}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Properties Under Review */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-white font-display flex items-center space-x-2">
          <span>Shortlisted Properties Under Family Vote</span>
          <span className="text-xs text-slate-400 font-sans font-normal">
            (Requires min 3 approvals to unlock site visit)
          </span>
        </h3>

        <div className="space-y-4">
          {properties.map((prop) => (
            <div
              key={prop.id}
              className={`p-5 rounded-3xl border transition-all ${
                prop.isUnlockedForVisit
                  ? 'bg-[#101520] border-emerald-500/40 shadow-xl'
                  : 'bg-[#101520] border-slate-800'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xl font-bold text-white font-display">{prop.title}</span>
                    <span className="px-2 py-0.5 rounded-lg text-xs font-bold bg-[#D4AF37]/20 text-[#D4AF37] font-mono">
                      {prop.price}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{prop.locality}</p>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">AI Family Fit</span>
                    <span
                      className={`text-2xl font-black font-mono ${
                        prop.familyFitPct >= 85 ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {prop.familyFitPct}%
                    </span>
                  </div>

                  <div className="border-l border-slate-800 pl-3">
                    {prop.isUnlockedForVisit ? (
                      <div className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center space-x-1.5">
                        <Unlock className="w-4 h-4" />
                        <span>Visit Booking Unlocked</span>
                      </div>
                    ) : (
                      <div className="px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center space-x-1.5">
                        <Lock className="w-4 h-4" />
                        <span>Needs 1 More Approval</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Multi-Criteria Metrics Breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 my-4">
                <div className="p-2.5 rounded-xl bg-[#161D2B] border border-slate-800 text-xs">
                  <span className="text-[10px] text-slate-400 flex items-center space-x-1">
                    <Compass className="w-3.5 h-3.5 text-amber-400" />
                    <span>Vastu Fit</span>
                  </span>
                  <span className="font-bold text-white font-mono mt-1 block">{prop.vastuScore}/100</span>
                </div>

                <div className="p-2.5 rounded-xl bg-[#161D2B] border border-slate-800 text-xs">
                  <span className="text-[10px] text-slate-400 flex items-center space-x-1">
                    <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Budget Fit</span>
                  </span>
                  <span className="font-bold text-white font-mono mt-1 block">{prop.budgetScore}/100</span>
                </div>

                <div className="p-2.5 rounded-xl bg-[#161D2B] border border-slate-800 text-xs">
                  <span className="text-[10px] text-slate-400 flex items-center space-x-1">
                    <GraduationCap className="w-3.5 h-3.5 text-blue-400" />
                    <span>CBSE School</span>
                  </span>
                  <span className="font-bold text-white font-mono mt-1 block">{prop.schoolDistanceKm} km</span>
                </div>

                <div className="p-2.5 rounded-xl bg-[#161D2B] border border-slate-800 text-xs">
                  <span className="text-[10px] text-slate-400 flex items-center space-x-1">
                    <Trees className="w-3.5 h-3.5 text-teal-400" />
                    <span>Park Access</span>
                  </span>
                  <span className="font-bold text-white font-mono mt-1 block">{prop.parkProximityMeters}m walk</span>
                </div>

                <div className="p-2.5 rounded-xl bg-[#161D2B] border border-slate-800 text-xs">
                  <span className="text-[10px] text-slate-400 flex items-center space-x-1">
                    <Car className="w-3.5 h-3.5 text-purple-400" />
                    <span>Office Commute</span>
                  </span>
                  <span className="font-bold text-white font-mono mt-1 block">{prop.commuteMinsCyberCity} mins</span>
                </div>
              </div>

              {/* Member Voting Strip */}
              <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs text-slate-400 font-medium">Family Votes:</span>
                  {members.map((m) => {
                    const vote = prop.votes[m.id];
                    return (
                      <div key={m.id} className="flex items-center space-x-1.5 bg-[#161D2B] px-2.5 py-1 rounded-xl border border-slate-800 text-xs">
                        <span className="font-semibold text-slate-300">{m.name.split(' ')[0]}:</span>
                        {vote === 'approve' ? (
                          <span className="text-emerald-400 font-bold flex items-center space-x-0.5">
                            <ThumbsUp className="w-3 h-3" />
                            <span>Yes</span>
                          </span>
                        ) : vote === 'reject' ? (
                          <span className="text-rose-400 font-bold flex items-center space-x-0.5">
                            <ThumbsDown className="w-3 h-3" />
                            <span>No</span>
                          </span>
                        ) : (
                          <span className="text-slate-500 font-mono">Pending</span>
                        )}
                        <div className="flex space-x-1 pl-1.5 border-l border-slate-700">
                          <button
                            onClick={() => castVote(prop.id, m.id, 'approve')}
                            className="p-1 hover:text-emerald-400 text-slate-400"
                            title="Vote Yes"
                          >
                            <ThumbsUp className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => castVote(prop.id, m.id, 'reject')}
                            className="p-1 hover:text-rose-400 text-slate-400"
                            title="Vote No"
                          >
                            <ThumbsDown className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {prop.isUnlockedForVisit && (
                  <button className="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow-lg shadow-emerald-600/30">
                    <Calendar className="w-4 h-4" />
                    <span>Book Verified Site Visit</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
