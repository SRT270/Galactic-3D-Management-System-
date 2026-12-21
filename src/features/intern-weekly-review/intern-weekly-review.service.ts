import { createClient } from "@/lib/supabase/client";
import {
  InternReviewDetails,
  InternWeeklyReview,
  MentorReviewDetails,
} from "./intern-weekly-review.types";

interface InternWeeklyReviewRow {
  id: string;
  intern_employee_id: string;
  mentor_employee_id: string;
  review_date: string;
  intern_data: InternReviewDetails;
  mentor_data: MentorReviewDetails;
  created_at: string;
  updated_at: string;
}

function getSupabaseClient() {
  const supabase = createClient();
  if (!supabase) {
    throw new Error("Supabase is not configured. Weekly reviews require a Supabase connection.");
  }
  return supabase;
}

function mapReview(row: InternWeeklyReviewRow): InternWeeklyReview {
  return {
    id: row.id,
    internEmployeeId: row.intern_employee_id,
    mentorEmployeeId: row.mentor_employee_id,
    reviewDate: row.review_date,
    internData: row.intern_data,
    mentorData: row.mentor_data,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class InternWeeklyReviewService {
  static async getReviews(): Promise<InternWeeklyReview[]> {
    const { data, error } = await getSupabaseClient()
      .from("intern_weekly_reviews")
      .select("*")
      .order("review_date", { ascending: false });

    if (error) {
      throw new Error(`Failed to load intern weekly reviews: ${error.message}`);
    }

    return (data as InternWeeklyReviewRow[]).map(mapReview);
  }

  static async createReview(params: {
    internEmployeeId: string;
    mentorEmployeeId: string;
    reviewDate: string;
    internData: InternReviewDetails;
  }): Promise<InternWeeklyReview> {
    const { data, error } = await getSupabaseClient()
      .from("intern_weekly_reviews")
      .insert({
        intern_employee_id: params.internEmployeeId,
        mentor_employee_id: params.mentorEmployeeId,
        review_date: params.reviewDate,
        intern_data: params.internData,
      })
      .select("*")
      .single();

    if (error) {
      throw new Error(`Failed to save intern weekly review: ${error.message}`);
    }

    return mapReview(data as InternWeeklyReviewRow);
  }

  static async saveInternSections(
    reviewId: string,
    internData: InternReviewDetails,
  ): Promise<InternWeeklyReview> {
    const { data, error } = await getSupabaseClient()
      .from("intern_weekly_reviews")
      .update({ intern_data: internData })
      .eq("id", reviewId)
      .select("*")
      .single();

    if (error) {
      throw new Error(`Failed to save intern sections: ${error.message}`);
    }

    return mapReview(data as InternWeeklyReviewRow);
  }

  static async saveMentorSections(
    reviewId: string,
    mentorData: MentorReviewDetails,
  ): Promise<InternWeeklyReview> {
    const { data, error } = await getSupabaseClient()
      .from("intern_weekly_reviews")
      .update({ mentor_data: mentorData })
      .eq("id", reviewId)
      .select("*")
      .single();

    if (error) {
      throw new Error(`Failed to save mentor sections: ${error.message}`);
    }

    return mapReview(data as InternWeeklyReviewRow);
  }
}
