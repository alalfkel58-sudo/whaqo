import React, { useRef } from 'react';
import type { CharacterProfile, CharacterStats } from '../types';
import { PlusIcon, TrashIcon, DownloadIcon, UploadIcon } from './icons';

interface ProfileTableProps {
  title: string;
  profiles: CharacterProfile[];
  setProfiles: React.Dispatch<React.SetStateAction<CharacterProfile[]>>;
  teamColor: string;
}

const ProfileTable: React.FC<ProfileTableProps> = ({ title, profiles, setProfiles, teamColor }) => {
  const addProfile = () => {
    const newProfile: CharacterProfile = {
      id: `profile_${Date.now()}_${Math.random()}`,
      name: '',
      stats: { health: 10, strength: 3, agility: 3, perception: 3, luck: 3 },
    };
    setProfiles([...profiles, newProfile]);
  };

  const removeProfile = (id: string) => {
    setProfiles(profiles.filter(p => p.id !== id));
  };

  const handleStatChange = (id: string, stat: keyof CharacterStats, value: string) => {
    const numValue = parseInt(value, 10) || 0;
    setProfiles(profiles.map(p => 
      p.id === id ? { ...p, stats: { ...p.stats, [stat]: numValue } } : p
    ));
  };

  const handleNameChange = (id: string, value: string) => {
    setProfiles(profiles.map(p => (p.id === id ? { ...p, name: value } : p)));
  };

  const headers = ['이름', '체력', '근력', '민첩', '관찰력', '행운', '삭제'];

  return (
    <div className="bg-white rounded-xl shadow-md p-4 md:p-6">
      <h2 className={`text-2xl font-bold mb-4 ${teamColor}`}>{title}</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-gray-200">
              {headers.map(header => <th key={header} className="p-3 text-sm font-semibold text-gray-500 uppercase tracking-wider">{header}</th>)}
            </tr>
          </thead>
          <tbody>
            {profiles.map((profile) => (
              <tr key={profile.id} className="border-b border-gray-200 last:border-b-0 hover:bg-green-50/50 transition-colors">
                <td className="p-2 w-2/5 min-w-[250px]"><input type="text" value={profile.name} onChange={e => handleNameChange(profile.id, e.target.value)} className="w-full bg-gray-100 rounded p-2 focus:ring-2 focus:ring-green-500 outline-none border border-transparent focus:border-green-500" placeholder="캐릭터 이름"/></td>
                {(Object.keys(profile.stats) as Array<keyof CharacterStats>).map(stat => (
                  <td key={stat} className="p-2"><input type="number" value={profile.stats[stat]} onChange={e => handleStatChange(profile.id, stat, e.target.value)} className="w-20 bg-gray-100 rounded p-2 focus:ring-2 focus:ring-green-500 outline-none border border-transparent focus:border-green-500"/></td>
                ))}
                <td className="p-2">
                  <button onClick={() => removeProfile(profile.id)} className="p-2 text-red-500 hover:text-red-700 hover:bg-red-100 rounded-full transition-colors"><TrashIcon className="h-5 w-5"/></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button onClick={addProfile} className="mt-4 flex items-center gap-2 px-4 py-2 bg-green-600 text-white hover:bg-green-700 rounded-md font-semibold transition-colors duration-200 shadow hover:shadow-lg">
        <PlusIcon className="h-5 w-5" />
        항목 추가
      </button>
    </div>
  );
};

interface SetupPageProps {
  allyProfiles: CharacterProfile[];
  setAllyProfiles: React.Dispatch<React.SetStateAction<CharacterProfile[]>>;
  enemyProfiles: CharacterProfile[];
  setEnemyProfiles: React.Dispatch<React.SetStateAction<CharacterProfile[]>>;
}

const SetupPage: React.FC<SetupPageProps> = ({ allyProfiles, setAllyProfiles, enemyProfiles, setEnemyProfiles }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const exportSettings = () => {
        const settings = {
            allies: allyProfiles,
            enemies: enemyProfiles,
        };
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(settings, null, 2));
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href", dataStr);
        downloadAnchorNode.setAttribute("download", "trpg_profiles.json");
        document.body.appendChild(downloadAnchorNode);
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
    };

    const importSettings = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const text = e.target?.result;
                    if (typeof text === 'string') {
                        const settings = JSON.parse(text);
                        if (settings.allies && Array.isArray(settings.allies)) {
                            setAllyProfiles(settings.allies);
                        }
                        if (settings.enemies && Array.isArray(settings.enemies)) {
                            setEnemyProfiles(settings.enemies);
                        }
                    }
                } catch (error) {
                    console.error("Error parsing settings file:", error);
                    alert("설정 파일을 불러오는 데 실패했습니다. 파일 형식이 올바른지 확인하세요.");
                }
            };
            reader.readAsText(file);
        }
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };


  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row gap-4 justify-end">
        <button onClick={exportSettings} className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-500 text-white hover:bg-blue-600 rounded-md font-semibold transition-colors duration-200 shadow hover:shadow-lg">
            <DownloadIcon className="h-5 w-5"/>
            설정 내보내기
        </button>
        <button onClick={() => fileInputRef.current?.click()} className="flex items-center justify-center gap-2 px-4 py-2 bg-emerald-500 text-white hover:bg-emerald-600 rounded-md font-semibold transition-colors duration-200 shadow hover:shadow-lg">
            <UploadIcon className="h-5 w-5"/>
            설정 불러오기
        </button>
        <input type="file" accept=".json" ref={fileInputRef} onChange={importSettings} className="hidden" />
      </div>
      <ProfileTable title="아군 프로필" profiles={allyProfiles} setProfiles={setAllyProfiles} teamColor="text-blue-600" />
      <ProfileTable title="적군 프로필" profiles={enemyProfiles} setProfiles={setEnemyProfiles} teamColor="text-red-600" />
    </div>
  );
};

export default SetupPage;