import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Study from './pages/Study';
import Create from './pages/Create';

import Settings from './pages/Settings';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/deck/:deckId" element={<Study />} />
        <Route path="/create" element={<Create />} />
        <Route path="/settings" element={<Settings />} />
        {/* Placeholders for future routes */}
      </Routes>
    </Router>
  );
}

export default App;
