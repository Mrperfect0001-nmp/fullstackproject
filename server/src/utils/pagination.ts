import { Document, Model, SortOrder } from 'mongoose';

export interface PaginationResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export const paginate = async <T extends Document>(
  model: Model<T>,
  query: Record<string, unknown>,
  page = 1,
  limit = 10,
  projection?: Record<string, unknown>,
  sort: Record<string, SortOrder> = { createdAt: -1 }
): Promise<PaginationResult<any>> => {
  const skip = (page - 1) * limit;
  const [total, items] = await Promise.all([
    model.countDocuments(query),
    model.find(query, projection).sort(sort).skip(skip).limit(limit).lean(),
  ]);
  const pages = Math.max(1, Math.ceil(total / limit));

  return { items, total, page, limit, pages };
};
