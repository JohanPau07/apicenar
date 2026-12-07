function getPagination(query, allowedSort = [], defaultSort = 'createdAt') {
  const page = Math.max(parseInt(query.page) || 1, 1);
  const pageSize = Math.min(Math.max(parseInt(query.pageSize) || 10, 1), 100);
  const sortBy = allowedSort.includes(query.sortBy) ? query.sortBy : defaultSort;
  const sortDirection = String(query.sortDirection).toLowerCase() === 'asc' ? 'asc' : 'desc';

  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
    sort: { [sortBy]: sortDirection === 'asc' ? 1 : -1 },
    sortBy,
    sortDirection,
  };
}

function paged(data, totalItems, p) {
  return {
    data,
    pagination: {
      page: p.page,
      pageSize: p.pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / p.pageSize),
      sortBy: p.sortBy,
      sortDirection: p.sortDirection,
    },
  };
}

function searchRegex(search) {
  if (!search || !String(search).trim()) return null;
  const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(escaped, 'i');
}

module.exports = { getPagination, paged, searchRegex };