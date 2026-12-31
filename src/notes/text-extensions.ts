import StarterKit from '@tiptap/starter-kit'
import {TextStyleKit} from '@tiptap/extension-text-style'
import Highlight from '@tiptap/extension-highlight'
import TextAlign from '@tiptap/extension-text-align'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import {TableKit} from '@tiptap/extension-table'

export function textExtensions(undoRedo:boolean) {
  return [
    StarterKit.configure({undoRedo:undoRedo?{}:false,link:{openOnClick:false,autolink:false,linkOnPaste:false,
      isAllowedUri:(value,context)=>/^https?:\/\//i.test(value)&&context.defaultValidate(value)}}),
    TextStyleKit,Highlight.configure({multicolor:true}),TextAlign.configure({types:['heading','paragraph']}),
    TaskList,TaskItem.configure({nested:true}),TableKit,
  ]
}
