/** The Yume crane: four folds of paper. `fold` plays them in one after another. */
export function Crane({ size = 28, fold }: { size?: number; fold?: boolean }) {
  return (
    <svg className={`crane${fold ? " fold" : ""}`} width={size} height={size} viewBox="586 564 915 915" fill="currentColor" aria-hidden="true">
      <path d="M601 588Q870 881 1102 1182L953 1301L763 1151Z" />
      <path d="M980 948L1226 747L1111 1115Z" />
      <path d="M1136 1198L1284 968Q1317 916 1373 944L1486 1010H1333L1248 1297L910 1455L949 1350Z" />
      <path d="M637 1275L838 1262L912 1319L878 1420Z" />
    </svg>
  );
}
