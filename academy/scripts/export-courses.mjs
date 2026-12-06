// Prints the course catalogue as JSON for scripts/build-resources.py.
import { COURSES } from '../src/data/courses.js';

process.stdout.write(JSON.stringify(COURSES));
