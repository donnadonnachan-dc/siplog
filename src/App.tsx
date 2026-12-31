import { useState } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { BottomNav } from './components/BottomNav';
import { DrinkPosterModal } from './components/DrinkPosterModal';
import { RecordModal } from './components/RecordModal';
import { CollectionPage } from './pages/CollectionPage';
import { HomePage } from './pages/HomePage';
import { PosterPage } from './pages/PosterPage';
import { ProfilePage } from './pages/ProfilePage';
import { StatisticsPage } from './pages/StatisticsPage';
import type { DrinkRecord } from './types/drink';

function AppShell() {
  const [recordOpen, setRecordOpen] = useState(false);
  const [editingDrink, setEditingDrink] = useState<DrinkRecord | null>(null);
  const [viewingDrink, setViewingDrink] = useState<DrinkRecord | null>(null);
  const location = useLocation();
  const hideNav = location.pathname === '/poster';

  const openNew = () => {
    setEditingDrink(null);
    setRecordOpen(true);
  };

  const openEdit = (drink: DrinkRecord) => {
    setViewingDrink(null);
    setEditingDrink(drink);
    setRecordOpen(true);
  };

  return (
    <div className="bg-journal min-h-screen">
      <main
        key={location.pathname}
        className="animate-page-in mx-auto min-h-screen w-full max-w-[480px] px-4 pt-5"
      >
        <Routes>
          <Route
            path="/"
            element={<HomePage onAddClick={openNew} onEditDrink={setViewingDrink} />}
          />
          <Route
            path="/collection"
            element={<CollectionPage onSelectDrink={setViewingDrink} />}
          />
          <Route path="/stats" element={<StatisticsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/poster" element={<PosterPage />} />
        </Routes>
      </main>

      {!hideNav && <BottomNav onAddClick={openNew} />}
      <DrinkPosterModal
        drink={viewingDrink}
        onClose={() => setViewingDrink(null)}
        onEdit={openEdit}
      />
      <RecordModal
        open={recordOpen}
        editingDrink={editingDrink}
        onClose={() => {
          setRecordOpen(false);
          setEditingDrink(null);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppShell />
    </HashRouter>
  );
}
