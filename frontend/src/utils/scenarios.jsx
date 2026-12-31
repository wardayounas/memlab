import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api';

const ScenarioContext = createContext(null);

export const useScenarios = () => useContext(ScenarioContext);

export function ScenarioProvider({ children }) {
  const [scenarios, setScenarios] = useState(null);
  const [error, setError] = useState('');

  async function refresh() {
    try {
      setScenarios((await api('GET', '/scenarios')).scenarios);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id) {
    try {
      await api('DELETE', `/scenarios/${id}`);
      setScenarios((items) => items.filter((item) => item.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  return (
    <ScenarioContext.Provider value={{ scenarios, error, refresh, remove }}>{children}</ScenarioContext.Provider>
  );
}
