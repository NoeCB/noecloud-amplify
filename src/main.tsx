import React from 'react';
import ReactDOM from 'react-dom/client';
import { Amplify } from 'aws-amplify';
import App from './App';
import './index.css';

// Carga automática de amplify_outputs.json generado por AWS Amplify durante el deploy
const outputModules = import.meta.glob('../amplify_outputs.json', { eager: true });
const outputEntry = Object.values(outputModules)[0] as { default?: Record<string, unknown> } | undefined;
const amplifyOutputs = outputEntry?.default ?? (outputEntry as Record<string, unknown> | undefined);

export const isAmplifyConfigured = Boolean(amplifyOutputs && Object.keys(amplifyOutputs).length > 0);

if (isAmplifyConfigured && amplifyOutputs) {
  Amplify.configure(amplifyOutputs);
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App isCloudConnected={isAmplifyConfigured} />
  </React.StrictMode>
);
