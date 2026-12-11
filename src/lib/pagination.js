/**
 * Builds a compact list of page numbers and ellipsis markers for pagination controls.
 * Example: [1, '...', 4, 5, 6, '...', 12]
 */
export function getPaginationItems(currentPage, totalPages) {
  if (totalPages <= 1) return [1];
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const items = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) {
    items.push('ellipsis-start');
  }

  for (let p = start; p <= end; p++) {
    items.push(p);
  }

  if (end < totalPages - 1) {
    items.push('ellipsis-end');
  }

  items.push(totalPages);
  return items;
}
