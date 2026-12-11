export default function SearchBox({ value, onChange }) {
  return (
    <div className="search-area">
      <label htmlFor="article-search">
        タイトル・本文から検索
      </label>

      <input
        id="article-search"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="例：React、useEffect"
      />
    </div>
  );
}