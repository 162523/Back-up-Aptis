import { transformWritingData } from "@shared/lib/utils/transformExcelDataToStructuredJSON";
import QuestionForm from "./writing-question-form";
import { Typography, Card } from "antd";
const { Title } = Typography;

export const DEFAULT_MAX_WORDS = {
  1: null,
  2: 45,
  3: 60,
  4: [75, 225],
};

const WritingTest = ({ dataExam }) => {
  const dataWriting = transformWritingData(dataExam);

  return (
    <div className="relative mx-auto p-5">
      {dataWriting?.Parts?.map((part, index) => (
        <div key={index}>
          <Card className="mb-4">
            <div className="mb-4 flex w-full items-center justify-between">
              <Title level={4} className="text-l mb-5 font-semibold">
                Question {part.Sequence} of {dataWriting.Parts.length}
              </Title>
            </div>
            {part.Questions?.map((question, qIndex) => (
              <div key={qIndex}>
                {question.ImageKeys && (
                  <div className="mb-4 flex justify-center">
                    <img
                      src={Array.isArray(question.ImageKeys) ? question.ImageKeys[0] : question.ImageKeys}
                      alt={`Question ${question.Sequence}`}
                      className="max-h-[400px] w-auto max-w-full rounded-lg object-contain"
                    />
                  </div>
                )}
                <QuestionForm
                  currentPart={question}
                  partNumber={part.Sequence}
                  answers={{}}
                  handleTextChange={null}
                  countWords={0}
                  wordCounts={0}
                  DEFAULT_MAX_WORDS={DEFAULT_MAX_WORDS}
                />
              </div>
            ))}
          </Card>
        </div>
      ))}
    </div>
  );
};

export default WritingTest;
