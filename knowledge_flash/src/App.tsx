import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import { useStore } from './store/useStore';
import Home from './pages/Home';
import Study from './pages/Study';
import Create from './pages/Create';
import Settings from './pages/Settings';
import DeckDetail from './pages/DeckDetail';
import Stats from './pages/Stats';

function App() {
  const fetchDecks = useStore(state => state.fetchDecks);

  useEffect(() => {
    fetchDecks();
  }, [fetchDecks]);

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/deck/:deckId" element={<DeckDetail />} />
        <Route path="/deck/:deckId/study" element={<Study />} />
        <Route path="/create" element={<Create />} />
        <Route path="/stats" element={<Stats />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </Router>
  );
}

export default App;

