import React from 'react';
import { AppProvider, useAppContext } from './context/AppContext';
import { BookList } from './components/BookList';
import { BookReader } from './components/BookReader';

const AppContent: React.FC = () => {
  const { isReading } = useAppContext();

  return (
    <div className="min-h-screen">
      {isReading ? <BookReader /> : <BookList />}
    </div>
  );
};

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
