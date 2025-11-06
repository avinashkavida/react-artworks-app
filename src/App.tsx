import React from 'react';
import ArtworkTable from './components/ArtworkTable';

export default function App() {
  return (
    <div className="container">
      <div className="card">
        <h2> Artworks Data</h2>
        <p className="text-muted">
          Browse, filter, and explore artwork data from the collection.
        </p>
        <ArtworkTable />
      </div>
    </div>
  );
}
