import {
    Filter as ScimFilter,
    parse,
    ValuePath,
    NotFilter,
    Compare,
    Suffix,
    LogExp,
    Operation
} from 'scim2-ast';
import { Filter as MongoFilter, Document } from 'mongodb';

export interface AdapterOptions {
    /**
     * map SCIM attribute path to MongoDB path
     * default: returns path as is
     */
    mapPath?: (path: string) => string;
}

export function toMongo<T extends Document = Document>(query: string | ScimFilter, options: AdapterOptions = {}): MongoFilter<T> {
    const filter = typeof query === 'string' ? parse(query) : query;
    return convert<T>(filter, options);
}

function convert<T extends Document = Document>(f: ScimFilter, options: AdapterOptions): MongoFilter<T> {
    switch (f.op) {
        case 'and':
            return { $and: (f as LogExp).filters.map(c => convert<T>(c, options)) } as MongoFilter<T>;
        case 'or':
            return { $or: (f as LogExp).filters.map(c => convert<T>(c, options)) } as MongoFilter<T>;
        case 'not':
            return convertNot<T>((f as NotFilter).filter, options);
        case '[]':
            return convertValuePath<T>(f as ValuePath, options);
        case 'pr':
            return convertPr<T>(f as Suffix, options);
        case 'eq':
        case 'ne':
        case 'co':
        case 'sw':
        case 'ew':
        case 'gt':
        case 'lt':
        case 'ge':
        case 'le':
        case 'in':
        case 'nin':
        case 'any':
        case 'all':
        case 'regexp':
            return convertCompare<T>(f as Compare, options);
        default:
            throw new Error(`Unknown operator: ${(f as Operation).op}`);
    }
}

function getPath(path: string, options: AdapterOptions): string {
    return options.mapPath ? options.mapPath(path) : path;
}

function convertNot<T extends Document = Document>(f: ScimFilter, options: AdapterOptions): MongoFilter<T> {
    // Simplify double negation
    if (f.op === 'not') {
        return convert<T>((f as NotFilter).filter, options);
    }
    
    // De Morgan's laws for Logical expressions
    if (f.op === 'or') {
        // not (A or B) -> (not A) and (not B) -> $and or $nor
        // Mongo $nor: [A, B] is equivalent to not (A or B)
        return { $nor: (f as LogExp).filters.map(c => convert<T>(c, options)) } as MongoFilter<T>;
    }
    if (f.op === 'and') {
        // not (A and B) -> (not A) or (not B)
        return { $or: (f as LogExp).filters.map(c => convertNot<T>(c, options)) } as MongoFilter<T>;
    }

    if (f.op === '[]') {
         const vp = f as ValuePath;
         const path = getPath(vp.attrPath, options);
         return { [path]: { $not: { $elemMatch: convert(vp.valFilter, options) } } } as MongoFilter<T>;
    }

    // For comparison operators, we can often invert them or use $not
    // Simple $not on the field
    if (isCompare(f) || f.op === 'pr') {
        return negateFieldQuery<T>(f, options);
    }

    throw new Error(`Cannot negate filter with op: ${f.op}`);
}

function isCompare(f: ScimFilter): boolean {
    return ['eq', 'ne', 'co', 'sw', 'ew', 'gt', 'lt', 'ge', 'le', 'in', 'nin', 'any', 'all', 'regexp'].includes(f.op);
}

function negateFieldQuery<T extends Document = Document>(f: ScimFilter, options: AdapterOptions): MongoFilter<T> {
    const path = getPath((f as any).attrPath, options);
    
    if (f.op === 'pr') {
        // not present -> $exists: false
        return { [path]: { $exists: false } } as MongoFilter<T>;
    }

    if (f.op === 'eq') {
        // not eq -> $ne
        return { [path]: { $ne: (f as Compare).compValue } } as MongoFilter<T>;
    }
    if (f.op === 'ne') {
        // not ne -> $eq
        return { [path]: { $eq: (f as Compare).compValue } } as MongoFilter<T>;
    }
    
    // For others, wrap in $not
    // We need the inner condition from convertCompare, but without the path key.
    const cond = getCompareCondition(f as Compare);
    return { [path]: { $not: cond } } as MongoFilter<T>;
}

function convertValuePath<T extends Document = Document>(f: ValuePath, options: AdapterOptions): MongoFilter<T> {
    const path = getPath(f.attrPath, options);
    return { [path]: { $elemMatch: convert(f.valFilter, options) } } as MongoFilter<T>;
}

function convertPr<T extends Document = Document>(f: Suffix, options: AdapterOptions): MongoFilter<T> {
    const path = getPath(f.attrPath, options);
    return { [path]: { $exists: true } } as MongoFilter<T>;
}

function convertCompare<T extends Document = Document>(f: Compare, options: AdapterOptions): MongoFilter<T> {
    const path = getPath(f.attrPath, options);
    const cond = getCompareCondition(f);
    return { [path]: cond } as MongoFilter<T>;
}

function getCompareCondition(f: Compare): any {
    const v = f.compValue;
    switch (f.op) {
        case 'eq': return { $eq: v };
        case 'ne': return { $ne: v };
        case 'gt': return { $gt: v };
        case 'lt': return { $lt: v };
        case 'ge': return { $gte: v };
        case 'le': return { $lte: v };
        case 'in': return { $in: v };
        case 'nin': return { $nin: v };
        case 'any': return { $in: v }; // assuming 'any' means field value is in list v
        case 'all': return { $all: v }; // field value (array) contains all of v
        case 'sw': return { $regex: `^${escapeRegex(String(v))}` };
        case 'ew': return { $regex: `${escapeRegex(String(v))}$` };
        case 'co': return { $regex: escapeRegex(String(v)) };
        case 'regexp': return { $regex: v };
        default: throw new Error(`Unsupported compare op: ${f.op}`);
    }
}

function escapeRegex(s: string) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
