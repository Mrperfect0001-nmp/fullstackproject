import { Request, Response, NextFunction } from 'express';
import mongoSanitize from 'mongo-sanitize';

export const sanitize = (req: Request, _res: Response, next: NextFunction): void => {
  req.body = mongoSanitize(req.body) as any;
  req.query = mongoSanitize(req.query) as any;
  req.params = mongoSanitize(req.params) as any;
  next();
};
