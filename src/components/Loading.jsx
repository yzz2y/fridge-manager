export default function Loading({ message }) {
  return (
    <div className="loading">
      <div className="spin" />
      <div>{message}</div>
    </div>
  );
}
