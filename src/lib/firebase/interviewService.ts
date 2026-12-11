import { collection, addDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from './config';
import { InterviewSessionRecord } from '@/types/interview';

const COLLECTION_NAME = 'interviews';

export const saveInterviewSession = async (
  session: Omit<InterviewSessionRecord, 'id'>
): Promise<string> => {
  const colRef = collection(db, COLLECTION_NAME);
  const docRef = await addDoc(colRef, session);
  return docRef.id;
};

export const getUserInterviews = async (uid: string): Promise<InterviewSessionRecord[]> => {
  const colRef = collection(db, COLLECTION_NAME);
  const q = query(colRef, where('uid', '==', uid));
  const snapshot = await getDocs(q);

  const records: InterviewSessionRecord[] = snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...(docSnap.data() as Omit<InterviewSessionRecord, 'id'>),
  }));

  return records.sort((a, b) => b.createdAt - a.createdAt);
};