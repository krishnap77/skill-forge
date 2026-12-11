import { doc, setDoc } from 'firebase/firestore';
import { db } from './config';
import { ParsedResumeData } from '@/types/auth';

export const saveParsedResumeToProfile = async (
  uid: string,
  fileName: string,
  parsedData: ParsedResumeData
): Promise<void> => {
  const userRef = doc(db, 'users', uid);
  await setDoc(
    userRef,
    {
      resumeFileName: fileName,
      parsedResume: parsedData,
      updatedAt: Date.now(),
    },
    { merge: true }
  );
};